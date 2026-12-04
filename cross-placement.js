(function(root){
  function calendarFields(task,target,today){
    const q=root.QuietDays;if(!q.valid(target)||!q.valid(today))return null;
    const dates=q.valid(task.start)&&q.valid(task.end)?q.shiftedTaskDates(task,task.start,target):{start:target,end:target};
    return dates?{...dates,hidden:false,calendarVisible:true,rollAfter:today}:null;
  }
  root.QuietCrossPlacement={calendarFields};if(typeof module!=='undefined')module.exports=root.QuietCrossPlacement;
})(typeof window!=='undefined'?window:globalThis);
