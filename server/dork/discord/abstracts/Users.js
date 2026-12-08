/**
 * @module Users
 * @description Discord abstraction module dealing with details, functions and data surrounding members and users
 * @author AzdenO
 */

//define globals
let Client;
let Log;
let SERVICENAME = "User Abstraction"

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function init
 * @description Initialise
 * @param {DiscordClient} client Initialised and connected client object
 * @param {Log} log logging function
 */
function init(client, log){
    Client = client;
    Log = log;
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function getMember
 * @description retrieve a member object from a discord id
 * @param {String} discordid The discord id of the member we wish to fetch information for
 * @returns {Promise<void>}
 */
async function getMember(discordid){
    Log(SERVICENAME, `Getting member with discord ID ${discordid}`,"INFO");
    try{
        let server = await Client.guilds.cache.get(process.env.SERVERID);
        return await server.members.fetch(discordid);
    }catch(err){
        Log(SERVICENAME, "Failed to fetch member","ERROR")
        return null;
    }

}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function getMemberId(member){
    return member.id;
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function getDisplayName
 * @description Get the display name of a member from a discord member object
 * @param {Member} member Discord member object
 */
function getDisplayName(member){
    return member.displayName
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function getAllMemberIDs
 * @description Function to retrieve all IDs for every member in the server
 */
async function getAllMemberIDs(){
    const server = await Client.guilds.fetch(process.env.SERVERID);
    const members = await server.members.fetch();
    let returnable = members.map(member=> member.id)
    Log(SERVICENAME, `Found ${returnable.length} members`,"INFO");
    return returnable;
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function kickMember
 * @description Kick a member from the server
 * @param {Member} member discord member object
 * @param {String} reason A string that appears in a server audit long as to why the member was kicked
 * @returns {Promise<boolean>} whether the member was kicked or not
 */
async function kickMember(member, reason){
    try{
        Log(SERVICENAME, "Kicking "+getDisplayName(member),"WARN");
        member.kick(reason);
        return true;
    }catch (e) {
        Log(SERVICENAME, `Could not kick ${getDisplayName(member)}:\n${e.stack}`,"ERROR");
        return false;
    }
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export default{
    init,
    getMember,
    getDisplayName,
    kickMember,
    getAllMemberIDs,
    getMemberId
}