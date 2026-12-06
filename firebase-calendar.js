const chunkSize = 100;

export function calendarBackend(db, sdk, uid) {
  const entries = sdk.collection(db, 'checkboxUsers', uid, 'records');
  const ref = key => sdk.doc(entries, key);
  return {
    watch(onState, onError) {
      return sdk.onSnapshot(entries, { includeMetadataChanges: true }, snapshot => {
        onState({
          fromCache: snapshot.metadata.fromCache,
          hasPendingWrites: snapshot.metadata.hasPendingWrites,
          records: snapshot.docs.map(document => document.data()),
        });
      }, onError);
    },
    async write(changes) {
      const writes = [];
      for (let start = 0; start < changes.length; start += chunkSize) {
        const batch = sdk.writeBatch(db);
        for (const change of changes.slice(start, start + chunkSize)) {
          const target = ref(change.key);
          if (change.create) {
            batch.set(target, change.create);
          } else if (change.remove) {
            batch.update(target, 'deleted', true);
          } else {
            const fields = change.patch.flatMap(([name, value]) => [
              new sdk.FieldPath('data', name), value === undefined ? sdk.deleteField() : value,
            ]);
            batch.update(target, ...fields);
          }
        }
        writes.push(batch.commit());
      }
      const results = await Promise.allSettled(writes);
      const failure = results.find(result => result.status === 'rejected');
      if (failure) throw failure.reason;
    },
    async importMissing(records) {
      const entriesToImport = [...records];
      let imported = 0;
      for (let start = 0; start < entriesToImport.length; start += chunkSize) {
        const group = entriesToImport.slice(start, start + chunkSize);
        imported += await sdk.runTransaction(db, async transaction => {
          const refs = group.map(([key]) => ref(key));
          const snapshots = await Promise.all(refs.map(document => transaction.get(document)));
          let added = 0;
          for (let index = 0; index < group.length; index++) {
            if (snapshots[index].exists()) continue;
            transaction.set(refs[index], group[index][1]);
            added++;
          }
          return added;
        });
      }
      return imported;
    },
  };
}
