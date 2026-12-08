/**
 * @module TaskManager
 * @description module dealing directly with activity notifications and auto deletion
 */

import DorkTime from "../../../../../services/utilities/time/Time.js"
import NotificationPreferences from "./notifPreferences.json" with {type: "json"}

let Abstracts
let ServiceManager
let deleteActivity
let collatePlayersList
let EmbedStorage
let Log

let deletionJobs = []
let notificationJobs = []

let SERVICENAME = "Activities Tasker"

/////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function init
 * @description initialise the activity task manager, collating jobs to be done and injecting requirements
 * @param abstracts discord abstracts
 * @param services service manager module
 * @param deleteCard delete card function part of the main controller
 * @param log logging function
 * @returns {Promise<void>}
 */
async function init(abstracts, services, deleteCard, log, collateplayersList, embedStorage) {
    Abstracts = abstracts
    ServiceManager = services
    deleteActivity = deleteCard
    Log = log
    collatePlayersList = collateplayersList
    EmbedStorage = embedStorage
    Log(SERVICENAME, "Beginning collation of tasks...","INFO");
    try{
        await collateTasks();
        Log(SERVICENAME, "All tasks scheduled","INFO");
    }catch(error){
        Log(SERVICENAME, `Unable to collate tasks\n\t${error.stack}`,"ERROR");
    }
}
/////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function collateTasks
 * @description collate all tasks. Usually called at startup or upon a midnight reset
 * @returns {Promise<void>}
 */
async function collateTasks(){
    Log(SERVICENAME, "Requesting all active activities...","INFO");
    const activities = await ServiceManager.getDatabaseManager().getAllActivities()
    for(const activity of activities){
        await scheduleActivityTasks(activity);
    }

}
/////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function scheduleActivityTasks
 * @description schedule notification and deletion tasks for a single activity
 * @param activity
 * @returns {Promise<void>}
 */
async function scheduleActivityTasks(activity){
    Log(SERVICENAME, `Scheduling tasks for activity with ID ${activity.code}`,"INFO")
    notificationJobs[activity.code] = {}
    if(withinDay(activity.time)===1){//if the activity starts within a day, schedule tasks for it
        scheduleDelete(activity)
        let playerList = await collatePlayersList(activity)
        for(const player of playerList){
            let prefRes = await ServiceManager.getDatabaseManager().getActivityNotificationPreference(player.id);
            if(!prefRes){
                Log(SERVICENAME, `Player ${player.id} has no notification preference, assigning default preference`,"INFO")
                await ServiceManager.getDatabaseManager().setActivityNotificationPreference(player.id, NotificationPreferences.auto)
                prefRes = NotificationPreferences.auto
            }
            scheduleNotif(activity, player.id, prefRes)
        }
    }
    else if(withinDay(activity.time)===2){//if activity has already started. Even though the deletion window may not have passed, the only case where this is true is a midday crash or restart, and so its much easier to delete the activity seen as its already started anyway
        Log(SERVICENAME, `Activity ${activity.code} has already started, deleting activity...`,"INFO")
        await deleteActivity(null, activity.code, process.env.BOTID, true)
    }else{
        Log(SERVICENAME, `Activity ${activity.code} commences in more than a day. Tasks will not be scheduled`,"INFO");
    }
}
/////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function scheduleDelete
 * @description schedule activity auto-deletion
 * @param {String} activity The activity object
 */
function scheduleDelete(activity){
    deletionJobs[activity.code] = setTimeout(async()=>{
        await autoDelete(activity.code)
    },getTaskDelay(activity.time)+1800000)
    Log(SERVICENAME, `Scheduled deletion for activity ${activity.code}`,"INFO");
}
/////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function autoDelete
 * @description function called when an activity is due to be deleted
 * @returns {Promise<void>}
 */
async function autoDelete(actId){
    Log(SERVICENAME, `Auto-deleting activity ${actId}`,"INFO");
    deleteActivity(null, actId, process.env.BOTID, true)
}
/////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function scheduleNotif
 * @description schedule a players activity notification
 * @returns {Promise<void>}
 */
function scheduleNotif(activity, player, preference){
    notificationJobs[activity.code][player] = setTimeout(async()=>{
        await autoNotify(activity.code, player)
    }, getTaskDelay(activity.time)-getNotificationDelay(preference))
    Log(SERVICENAME, `Notification task set for activity ${activity.code} and player ${player}`,"INFO");
}
/////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function autoNotify
 * @description function called when a player is due to have their activity notification sent out
 * @returns {Promise<void>}
 */
async function autoNotify(actId, player){
    Log(SERVICENAME, `Sending activity notification for activity ${actId} and user ${player}`,"INFO");
    let activity = await ServiceManager.getDatabaseManager().getActivity(actId);
    let embed = await EmbedStorage.createActivityCard(activity)
    embed.embed.embed.setTitle("Activity Notification");
    try{
        Abstracts.Messaging.sendToMember({
            embeds: [embed.embed.embed],
            files: embed.embed.attachments,
            content: ""
        }, await Abstracts.Members.getMember(player))
        Log(SERVICENAME, "Notification sent","INFO")
    }catch(error){
        Log(SERVICENAME, `Unable to send activity notification for activity ${actId} and user ${player}\n\t${error.stack}`,"ERROR");
    }

}
/////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function cancelActivityTasks
 * @description function called to kill any future tasks for an activity
 * @param actId
 * @returns {Promise<void>}
 */
function cancelActivityTasks(actId){
    Log(SERVICENAME, `Cancelling tasks for activity ${actId}`,"INFO");
    clearTimeout(deletionJobs[actId])
    for(const playerNotification of Object.values(notificationJobs[actId])){
        clearTimeout(playerNotification);
    }
}
/////////////////////////////////////////////////////////////////////////////////////////////////////
async function rescheduleActivityJobs(actId){
    Log(SERVICENAME, "Rescheduling tasks for activity with ID"+actId, "INFO");
    cancelActivityTasks(actId);
    await scheduleActivityTasks(await ServiceManager.getDatabaseManager().getActivity(actId));
}
/////////////////////////////////////////////////////////////////////////////////////////////////////
async function cancelPlayerNotification(actId, player){
    Log(SERVICENAME, `Cancelling notification job for activity ${actId} and player ${player}`,"INFO");
    clearTimeout(notificationJobs[actId][player])
}
/////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function updateNotificationPreferences
 * @description Update a specific users notification preference
 * @param {interaction} interaction discord command interaction
 * @param {String} user Discord ID of the user to update preferences for
 * @param {String} preference preference identifier
 * @returns {Promise<void>}
 */
async function updateNotificationPreferences(interaction,user, preference){
    Log(SERVICENAME, `Updating notification preference for user with ID ${user}`,"INFO");
    try{

    }catch(error){
        Log(SERVICENAME, `Unable to update users notification preference`)
    }
}
/////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function withinDay
 * @description check whether an activity starts in less than 24 hours
 */
function withinDay(start){
    let diff = (start*1000) - DorkTime.now("unixseconds");
    if(diff > DorkTime.getDayMillis()){
        return 0;//activity doesnt start for more than a day
    }else{
        if(diff<=0){
            return 2;//if activity has already started
        }else{
            return 1;//activity commences within a day
        }
    }
}
/////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function getTaskDelay
 * @Description get time time in milliseconds between now and when an activity starts
 * @param {number} start the time in milliseconds when the activity starts
 */
function getTaskDelay(start){
    return (start*1000) - DorkTime.now("unixseconds");
}
////////////////////////////////////////////////////////////////////////////////////////////////////
function getNotificationDelay(prefCode){
    switch(prefCode){
        case "1":
            return 600000
        case "2":
            return 1200000
        case "3":
            return 1800000
        case "4":
            return 2400000
        case "5":
            return 3000000
        case "6":
            return 3600000
    }
}
///////////////////////////////////////////////////////////////////////////////////////////////////
export default{
    init,
    cancelActivityTasks,
    scheduleActivityTasks,
    updateNotificationPreferences,
    rescheduleActivityJobs,
    cancelPlayerNotification,
}