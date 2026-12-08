/**
 * @module DatabaseAccess
 * @description SSOT and abstraction layer for all persistently stored data
 * @author AzdenO
 */

import MongoRemote from "mongodb";
import {ConnectionError} from "./errors/ConnectionError.js";
import DocumentGenerator from "./functionality/DocumentGenerator.js"
import PrimitiveOperations from "./functionality/PrimitiveOperations.js";
import primitiveOperations from "./functionality/PrimitiveOperations.js";

//define globals
let Client = null;
let Collections = null;
let Log = null;
let Resources = null;
let SERVICENAME = "Database Access";
/////////////////////////////////////////////////////////////////////////////////////
/**
 * @function init
 * @description initialise access to the database
 */
async function init(log, resources){
    Resources = resources;
    Log = log;
    Collections = Resources.getDatabaseConfig().collections;
    Log(SERVICENAME, "Database access initialising","INFO");
    await createConnection();
    PrimitiveOperations.injectRequirements(Client, Log);

}
/////////////////////////////////////////////////////////////////////////////////////
/**
 * @function createConnection
 * @description Open a connection pool to the mongo atlas server
 * @returns {Promise<void>}
 */
async function createConnection(){
    Log(SERVICENAME, "Creating connection to Atlas","INFO")

    Client = new MongoRemote.MongoClient(process.env.MONGOSTRING,{
        serverApi:{
            version: MongoRemote.ServerApiVersion.v1,
            strict: true,
            deprecationErrors: true
        },
        maxPoolSize: 20,

    });
    try{
        await Client.connect()
        Log(SERVICENAME, "Connection to Atlas established","INFO")
    }catch (e) {
        Log(SERVICENAME, "Failed to connect to Atlas:\n"+e.stack,"ERROR");
        process.exit(-1)//if a connection cannot be established at startup, then exit

    }
}
/////////////////////////////////////////////////////////////////////////////////////
/**
 * @function fetchUserPermissionLevel
 * @description fetch a users permission level from a discord ID
 * @returns {Promise<String || null>}
 */
async function fetchUserPermissionLevel(discordID){
    Log(SERVICENAME,"Fetching permission level for user with discord ID: "+discordID, "INFO");
    let userDoc;
    try{
        userDoc = await PrimitiveOperations.getDocument(
            Collections.usermain.db,
            Collections.usermain.collection,
            "DiscordID",
            discordID
        )
    }catch (e) {
        Log(SERVICENAME, `Permission fetch failure:\n${e.message}`,"ERROR");
        return null;
    }
    Log(SERVICENAME, "Permission level for user found","INFO");
    return userDoc.Permissions.level;
}
////////////////////////////////////////////////////////////////////////////////////
/**
 * @function createActivity
 * @description create an activity on the database
 * @param {{code: String, game: String, type: String, time: Number, title: String, description: String, joined: String[], maxJoin: Number, learners?: String[], maxLearn?: Number, owner: String, destination: String}} activity
 * @returns {Promise<boolean>}
 */
async function createActivity(activity){
    Log(SERVICENAME, `Uploading new activity with ID ${activity.code} to database`, "INFO");
    try{
        await PrimitiveOperations.sendDocument(
            Collections.events.db,
            Collections.events.collection,
            activity
        )
        Log(SERVICENAME, "Activity uploaded","INFO");
        return true
    }catch (e) {
        Log(SERVICENAME, "Could not upload activity\n\t"+e.stack,"ERROR");
        return false;
    }
}
////////////////////////////////////////////////////////////////////////////////////
/**
 * @function deleteActivity
 * @description delete an activity from the database
 * @param {String} actId The ID code of the activity to delete
 * @returns {Promise<boolean>}
 */
async function deleteActivity(actId){
    try{
        await PrimitiveOperations.deleteDocument(
            Collections.events.db,
            Collections.events.collection,
            "code",
            actId
        )
        Log(SERVICENAME, `Successfully deleted activity with ID ${actId}`,"INFO");
        return true;
    }catch (e) {
        Log(SERVICENAME, `Was unable to delete activity with ID ${actId}\n\t${e.stack}`,"ERROR");
        return false;
    }
}
////////////////////////////////////////////////////////////////////////////////////
/**
 * @function getActivity
 * @description retrieve an activity document from the database
 * @param {String} actId The id of the activity to retrieve
 * @returns {Promise<boolean | Object>}
 */
async function getActivity(actId){
    try{
        let activity = await primitiveOperations.getDocument(
            Collections.events.db,
            Collections.events.collection,
            "code",
            actId
        )
        Log(SERVICENAME, "Successfully retrieved activity with ID"+actId, "INFO");
        return activity;
    }catch (e) {
        Log(SERVICENAME, `Unable to retrieve activity with ID ${actId} from database\n\t${e.stack}`, "ERROR");
        return false;
    }
}
////////////////////////////////////////////////////////////////////////////////////
/**
 * @function updateActivity
 * @description update an existing activity on the database
 */
async function updateActivity(actId, activity){
    try{
        Log(SERVICENAME, `Updating activity with ID ${actId}`,"INFO");
        await primitiveOperations.replaceDocument(
            Collections.events.db,
            Collections.events.collection,
            "code",
            actId,
            activity
        )
        Log(SERVICENAME, "Activity successfully updated", "INFO")
        return true;
    }catch (e) {
        Log(SERVICENAME, `Unable to update activity with ID ${actId}\n\t${e.stack}`,"ERROR");
        return false;
    }
}
////////////////////////////////////////////////////////////////////////////////////
/**
 * @function getAllACtivityIDS
 * @description get every activity ID of every activity on the database
 * @returns {Promise<void>}
 */
async function getAllActivityIDs(){
    Log(SERVICENAME, "Fetching all activity IDs from database","INFO");
    try{
        let IDs = await PrimitiveOperations.getDistinct(
            Collections.events.db,
            Collections.events.collection,
            "code"
        )
        return IDs;
    }catch (e) {
        Log(SERVICENAME, "Could not retrieve list of IDs","ERROR");
        return false
    }
}
////////////////////////////////////////////////////////////////////////////////////
/**
 * @function getAllActivities
 * @description get every activity document from the database
 * @returns {Promise<void>}
 */
async function getAllActivities(){
    Log(SERVICENAME, "Fetching all activities from database","INFO");
    try{
        let actList = await PrimitiveOperations.getAllCollectionDocuments(
            Collections.events.db,
            Collections.events.collection,
        )
        return actList
    }catch (e) {
        Log(SERVICENAME, "Couldnt not retrieve list of activities","ERROR");
        return false;
    }
}
////////////////////////////////////////////////////////////////////////////////////
/**
 * @function setActivityNotificationPreference
 * @description set a users activity notification preference on the database
 * @param discordId
 * @param preference
 * @returns {Promise<void>}
 */
async function setActivityNotificationPreference(discordId, preference){
    Log(SERVICENAME, `Setting activity notification preference for user with Discord ID ${discordId} and preference ${preference}`,"INFO");
    await primitiveOperations.replaceDocument(
        Collections.preferences.db,
        Collections.preferences.collection,
        "discordId",
        discordId,
        {
            discordId: discordId,
            activityPreference: preference
        },
        true
    )
}
////////////////////////////////////////////////////////////////////////////////////
/**
 * @function getActivityNotificationPreference
 * @description get a users activity notification preference
 * @param discordId
 * @returns {Promise<void>}
 */
async function getActivityNotificationPreference(discordId){
    Log(SERVICENAME, `Retrieving activity notification preference for user with discord ID ${discordId}`,"INFO")
    try{
        let res = await primitiveOperations.getDocument(
            Collections.preferences.db,
            Collections.preferences.collection,
            "discordId",
            discordId,
        );
        return res.activityPreference
    }catch (e) {
        Log(SERVICENAME, `No activity notification preference found for user with discord ID ${discordId}`,"WARN");
        return false;
    }
}
////////////////////////////////////////////////////////////////////////////////////
export default{
    init,
    fetchUserPermissionLevel,
    createActivity,
    deleteActivity,
    getActivity,
    updateActivity,
    getAllActivityIDs,
    getAllActivities,
    setActivityNotificationPreference,
    getActivityNotificationPreference
}