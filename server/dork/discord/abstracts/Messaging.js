/**
 * @module Messaging
 * @description Discord module that abstracts over how Discord.js messages channels or individual people
 */

//import static abstracts
import MessageWrapper from "./MessageWrapper.js";

//define globals
let Client;
let Log;
let ServerBus;
let Resources;
let Config;
let nextMessageSend = Date.now();
let nextChannelSend = Date.now();
const SERVICENAME = "Messaging Service"
////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function init
 * @description provide necessary dependencies
 */
function init(logger, client, bus, resources){
    Client = client;
    Log = logger;
    ServerBus = bus;
    Resources = resources;
    Config = Resources.getMessagingConfig()
    linkServerEvents();
}
////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function waitForRateLimit
 * @description Function to wait for the global rate limit to pass
 * @param {boolean} type bool to indicate whether this is to set the channel or dm limit
 * @returns {Promise<void>}
 */
async function waitForRateLimit(type){
    let limit;
    if(type){
        limit = nextMessageSend
    }else{
        limit = nextChannelSend
    }

    const now = Date.now();
    if(!Date.now()>limit){
        await new Promise(resolve => setTimeout(resolve, limit-now));
    }
}
////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function setNextLimit
 * @description Set the next time a message can be sent
 * @param {boolean} type bool to indicate whether this is to set the channel or dm limit
 */
function setNextLimit(type){
    if(type){
        nextMessageSend = Date.now()+2000;
    }else{
        nextChannelSend = Date.now()+500;
    }
}
////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function linkServerEvents
 * @description Link any functions and logic to specific internal events
 * @returns {Promise<void>}
 */
async function linkServerEvents(){

    /////////////////////////////////////////////////////////////
    ServerBus.on("log-event", (log)=>{
        if(sendToChannel({content: log}, Config.logChannel)){

        }else{

        }
    })
    ////////////////////////////////////////////////////////////
}
////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function sendToMember
 * @description send a direct message to a member
 * @param {{embeds?: any[], content: string, files?: any[]}} message The message to be sent, along with any discord compatible embeds
 * @param member
 * @returns {Promise<boolean>} boolean indicative of message success
 */
async function sendToMember(message, member){
    await waitForRateLimit(true);
    try{
        await member.send({
            embeds: message.embeds ? message.embeds : null,
            content: message.content,
            files: message.files ? message.files : null,
        })
        setNextLimit(true)
        return true;
    }catch(e){
        console.log(e.stack)
        return false;
    }
}
////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function sendToChannel
 * @description Send a message to a specific server channel
 * @param {{components?: any[], embeds?: any[], content: string, files?: any[]}} message Discord compatible message object
 * @param {String} channelID ID of channel to send to
 * @returns {Promise<boolean>}
 */
async function sendToChannel(message, channelID){
    await waitForRateLimit(false)
    try{
        const destination = await getChannel(channelID);
        if(destination!=null){
            let res = await destination.send({
                embeds: message.embeds ? message.embeds : null,
                content: message.content,
                components: message.components ? message.components : null,
                files: message.files ? message.files : null,
            })
            setNextLimit(false)
            return res
        }else{
            return false;
        }
    }catch(err){
        console.log(err.stack)
        return false;
    }
}
////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function deleteMessage
 * @description delete a message from a discord channel using a message id and channel id
 * @param {String} msgId
 * @param {String} chlId
 * @returns {Promise<void>}
 */
async function deleteMessage(msgId, chlId){
    const channel = await Client.channels.fetch(chlId)
    const message = await channel.messages.fetch(msgId)
    await message.delete()
}
////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function editMessage
 * @description edit an existing message
 * @param {String} msgId ID of the message
 * @param {String} chlId channel ID where the message was sent
 * @param {{components?: any[], embeds?: any[], content: string, files?: any[]}} content The new message content
 * @returns {Promise<void>}
 */
async function editMessage(msgId, chlId, content){
    const channel = await Client.channels.fetch(chlId)
    const message = await channel.messages.fetch(msgId)

    try{
        await message.edit({
            content: content.content,
            embeds: content.embeds ? content.embeds : null,
            components: content.components ? content.components : null,
            files: content.files ? content.files : null,
        })
        return true;
    }catch(e){
        return false;
    }
}
////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function getChannel
 * @description Get a discord channel object from a channel id
 * @param {String} channelID The id of the channel to fetch
 * @returns {Channel | null} The channel object or null if no channel exists or an error occurred
 */
async function getChannel(channelID){
    try{
        let channel = await Client.channels.fetch(channelID);
        return channel

    }catch(err){
        return null;
    }
}
////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function fetchMessageSpan
 * @description fetch all messages within the provided time span from the provided channel
 * @param {String} channelID The id string of the channel to fetch messages from
 * @param {number} span unix seconds of time to go  back to
 * @returns {Promise<MessageWrapper[]| null>} a list of messages individually wrapped or null if something went wrong
 */
async function fetchMessageSpan(channelID, span){
    let fetch = true;
    let collation = [];
    let batchCounter = 0;
    let lastmessage;
    try{
        let channel = await getChannel(channelID);
        if(channel===null){
            return null;
        }
        while(fetch){
            const batch = await channel.messages.fetch({
                limit: 100,
                ...(lastmessage && {before: lastmessage})
            })
            batchCounter++;
            if(batch.size===0){
                break;
            }
            lastmessage = batch.last().id
            for(const msg of batch.values()){
                const message = new MessageWrapper(msg)
                if(message.getTimeStamp() >= span){
                    collation.push(message);
                }
            }
            if(new MessageWrapper(batch.last()).getTimeStamp() <= span){
                break;
            }
        }
        return collation;
    }catch(err){
        console.log(err.stack);
        return null;
    }


}
////////////////////////////////////////////////////////////////////////////////////////////////////////
export default{
    init,
    sendToMember,
    sendToChannel,
    fetchMessageSpan,
    getChannel,
    deleteMessage,
    editMessage,

}