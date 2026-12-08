/**
 * @module NewMemberController
 * @description Controller for new member discord event
 * @author AzdenO
 */

//import functionality modules
import CommandRegister from "../WelcomeController/functionality/CommandRegister.js";
import EmbedStorage from "../WelcomeController/functionality/EmbedStorage.js";
import {genNumber, genCode} from "../../../../../services/utilities/random/RandomGenerator.js"

//define globals
let Resources = null;
let Client = null;
let Log = null;
let ServiceManager = null;
let DiscordEvents = null;
let Abstracts;
let Config;
let SERVICENAME = "Server Join Controller"
////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function init
 * @description Provide controller module with necessary dependencies and perform any necessary logic before operations
 * commence
 */
function init(resources, client, log, servicemanager, events, abstracts){
    Resources = resources;
    Client = client;
    Log = log;
    ServiceManager = servicemanager;
    DiscordEvents = events;
    Config = Resources.getWelcomingConfig();
    Abstracts = abstracts;
    EmbedStorage.injectAbstract(Abstracts.EmbedGenerator)

    Log(SERVICENAME, "Linking events...","INFO");
    linkEvents();
    Log(SERVICENAME, "Linking controller commands...","INFO")
    CommandRegister.loadCommands(Abstracts.CommandGenerator, log, Config.welcomes);
}
////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function linkEvents
 * @description link all discord events that lend to this modules purpose to necessary functions and logic
 */
function linkEvents(){

    ///////////////////////////////////////////////////////////////////////////////////
    /**
     * @controller MemberJoin
     * @description execution flow for when an event pertaining to a new member joining the server is
     * recieved
     */
    Client.on(DiscordEvents.GuildMemberAdd, async(member) => {
        await welcome(member);
    });
    ///////////////////////////////////////////////////////////////////////////////////
    /**
     * @controller InteractionCreate
     * @description check if the interaction is a command and route it to the command processor
     */
    Client.on(DiscordEvents.InteractionCreate, async (interaction)=>{
        let origin = Abstracts.InteractionProcessor.getInteractionOrigin(interaction);
        let member = await Abstracts.InteractionProcessor.getMember(interaction);
        let caller = Abstracts.InteractionProcessor.getCaller(interaction);
        if(Abstracts.InteractionProcessor.getInteractionType(interaction)==="Command"){
            await commandProcessor(interaction,origin,member, caller);
        }
    });
    ///////////////////////////////////////////////////////////////////////////////////
}
///////////////////////////////////////////////////////////////////////////////////////
/**
 * @function commandProcessor
 * @description check for controller command matches and dispatch to appropriate handlers
 * @param {Interaction} interaction
 * @param {String} origin channel id the command was used in
 * @param {Member} member discord member object for member who used command
 * @returns {Promise<void>}
 */
async function commandProcessor(interaction, origin, member, caller){


    switch(Abstracts.InteractionProcessor.getCommandName(interaction)){
        case "set_welcome_channel":
            Log(SERVICENAME, "Command {set_welcome_channel} recieved","INFO")
            if(await ServiceManager.getSecurityService().verifyPermissionLevel({idval: caller, idType: "discord"},1)){
                await setWelcomeChannel(interaction, origin)
            }else{
                Log(SERVICENAME, `Security warning, user ${Abstracts.Members.getDisplayName(member)} attempted to set the welcome channel`,"WARN");
                await Abstracts.InteractionProcessor.sendStandardReply(interaction, "InvPerm")
            }
            break;
        case "simulate_join":
            Log(SERVICENAME,"Command {simulate_join} recieved", "INFO")
            if(await ServiceManager.getSecurityService().verifyPermissionLevel({idval: caller, idType: "discord"},2)){
                await simulateServerJoin(interaction, member)
            }else{
                Log(SERVICENAME, `Security warning, user ${Abstracts.Members.getDisplayName(member)} attempted to simulate a server join`,"WARN");
                await Abstracts.InteractionProcessor.sendStandardReply(interaction, "InvPerm")
            }
            break;
        case "add_welcome_message":
            Log(SERVICENAME,"Command {add_welcome_message} recieved", "INFO")
            if(await ServiceManager.getSecurityService().verifyPermissionLevel({idval: caller, idType: "discord"},2)){
                await addWelcomeMessage(interaction)
            }else{
                Log(SERVICENAME, `Security warning, user ${Abstracts.Members.getDisplayName(member)} attempted to add a message to the welcome bank`,"WARN");
                await Abstracts.InteractionProcessor.sendStandardReply(interaction, "InvPerm")
            }
            break;
        case "view_welcome_messages":
            Log(SERVICENAME,"Command {view_welcome_messages} recieved", "INFO")
            if(await ServiceManager.getSecurityService().verifyPermissionLevel({idval: caller, idType: "discord"},2)){
                await viewWelcomeMessages(interaction)
            }else{
                Log(SERVICENAME, `Security warning, user ${Abstracts.Members.getDisplayName(member)} attempted to view the welcome bank`,"WARN");
                await Abstracts.InteractionProcessor.sendStandardReply(interaction, "InvPerm")
            }
            break;
        case "remove_welcome_message":
            Log(SERVICENAME,"Command {remove_welcome_messages} recieved", "INFO")
            if(await ServiceManager.getSecurityService().verifyPermissionLevel({idval: caller, idType: "discord"},2)){
                await removeWelcomeMessage(interaction)
            }else{
                Log(SERVICENAME, `Security warning, user ${Abstracts.Members.getDisplayName(member)} attempted to remove a message from the welcome bank`,"WARN");
                await Abstracts.InteractionProcessor.sendStandardReply(interaction, "InvPerm")
            }
            break;
        case "welcome_switch":
            Log(SERVICENAME,"Command {welcome_switch} recieved", "INFO")
            if(await ServiceManager.getSecurityService().verifyPermissionLevel({idval: caller, idType: "discord"},1)){
                await setWelcomingState(interaction)
            }else{
                Log(SERVICENAME, `Security warning, user ${Abstracts.Members.getDisplayName(member)} attempted to manipulate welcoming activation state`,"WARN");
                await Abstracts.InteractionProcessor.sendStandardReply(interaction, "InvPerm")
            }
            break;
        default:
            break;
    }
}
///////////////////////////////////////////////////////////////////////////////////////
/**
 * @function welcome
 * @description Perform welcoming logic including sending a direct message to the member and sending a welcome message to the welcome channel
 * @param {Member} member Discord member object of member who joined
 * @returns {Promise<void>}
 */
async function welcome(member){
    if(Config.welcomingOn){
        Log(SERVICENAME, `Welcoming new member ${Abstracts.Members.getDisplayName(member)} to Skill Issues Inc.`,"INFO");
        let success = await Abstracts.Messaging.sendToMember({
            embeds: [EmbedStorage.getWelcomeEmbed().embed],
            content:"",
            files: EmbedStorage.getWelcomeEmbed().attachments,
        }, member);
        Log(SERVICENAME, `Welcome DM sent:${success}`,"INFO")
        if(Config.welcomes.length>0){
            await Abstracts.Messaging.sendToChannel({
                content: getWelcomeMessage(Abstracts.Members.getMemberId(member))
            }, Config.welcomeChannel)
            Log(SERVICENAME, "Sent message to welcome channel", "INFO");
        }else{
            Log(SERVICENAME, "There are no welcome messages present in the configuration file","WARN");
        }
    }else{
        Log(SERVICENAME, "Welcoming is turned off","INFO");
    }
}
///////////////////////////////////////////////////////////////////////////////////////
/**
 * @function setWelcomeChannel
 * @description set/update the channel id of where welcome messages are sent
 * @param {interaction} interaction
 * @param {String} origin The channel id of where the command originated from
 * @returns {Promise<void>}
 */
async function setWelcomeChannel(interaction, origin){
    Log(SERVICENAME, "Setting welcome channel to command origin","INFO")
    Config.welcomeChannel = origin;
    Resources.overWriteConfig("welcoming")
    Abstracts.InteractionProcessor.interactionReply(interaction,{
        content: Config.interactionReplies.destinationChannelSet
    }, true)
}
///////////////////////////////////////////////////////////////////////////////////////
/**
 * @function addWelcomeMessage
 * @description Add a new welcome message to the list of existing welcome messages
 * @param {interaction} interaction
 */
async function addWelcomeMessage(interaction){
    const message = Abstracts.InteractionProcessor.getInteractionStringInput(interaction, "message");
    if(message.length<=Config.maximumMessageLength){
        if(message.includes("[NAME]")){
            if(Config.welcomes.length<=Config.maxMessages){
                Config.welcomes.push({
                    message: message,
                    id: genCode(6)
                });
                Resources.overWriteConfig("welcoming");
                await CommandRegister.loadRemoveMessages(Config.welcomes, true)
                Abstracts.InteractionProcessor.interactionReply(interaction,{
                    content: Config.interactionReplies.messageAdded
                }, true)
            }else{
                Abstracts.InteractionProcessor.interactionReply(interaction,{
                    content: Config.interactionReplies.messageMax
                }. true)
            }
        }else{
            Abstracts.InteractionProcessor.interactionReply(interaction,{
                content: Config.interactionReplies.missingReplacer
            }, true)
        }
    }else{
        Abstracts.InteractionProcessor.interactionReply(interaction,{
            content: Config.interactionReplies.messageTooLong
        },true)
    }
}
///////////////////////////////////////////////////////////////////////////////////////
/**
 * @function viewWelcomeMessages
 * @description view the current list of existing welcome messages
 * @param {interaction} interaction
 * @returns {Promise<void>}
 */
async function viewWelcomeMessages(interaction){
    Log(SERVICENAME, "Constructing embed view for messages...","INFO");
    const embed = EmbedStorage.getViewMessages(Config.welcomes);
    await Abstracts.InteractionProcessor.interactionReply(interaction,{
        embeds: [embed.embed],
        files: embed.attachments,
        content:""
    }, true);
    Log(SERVICENAME, "Message view sent","INFO");
}
///////////////////////////////////////////////////////////////////////////////////////
/**
 * @function removeWelcomeMessage
 * @description remove a welcome message from the list of welcome messages
 * @param {interaction} interaction
 * @returns {Promise<void>}
 */
async function removeWelcomeMessage(interaction){
    Log(SERVICENAME,`Removing welcome message with ID: ${Abstracts.InteractionProcessor.getStringOptionValue(interaction, "message")}`,"INFO");
    const messageID = Abstracts.InteractionProcessor.getStringOptionValue(interaction, "message");
    Config.welcomes = Config.welcomes.filter(message => message.id !== messageID);
    Log(SERVICENAME, "Message removed","INFO");
    Resources.overWriteConfig("welcoming");
    await CommandRegister.loadRemoveMessages(Config.welcomes,true);
    Abstracts.InteractionProcessor.interactionReply(interaction,{
        content: Config.interactionReplies.messageRemoved
    }, true);

}
///////////////////////////////////////////////////////////////////////////////////////
/**
 * @function simulateServerJoin
 * @description simulate the command caller being a new join to the server
 * @param interaction
 * @returns {Promise<void>}
 */
async function simulateServerJoin(interaction, member){
    Log(SERVICENAME, "Simulating server join","INFO");
    Client.emit(DiscordEvents.GuildMemberAdd, member);
    Abstracts.InteractionProcessor.interactionReply(interaction,{
        content: Config.interactionReplies.joinSimulated
    }, true)
}
///////////////////////////////////////////////////////////////////////////////////////
/**
 * @function setWelcomingState
 * @description Set whether server welcoming is turned on or off
 * @param {interaction} interaction
 * @returns {Promise<void>}
 */
async function setWelcomingState(interaction){
    let state = Abstracts.InteractionProcessor.getStringOptionValue(interaction, "state");
    Config.welcomingOn = state !== "0";
    Resources.overWriteConfig("welcoming");
    Abstracts.InteractionProcessor.interactionReply(interaction,{
        content: Config.interactionReplies.welcomingState
    }, true)
}
///////////////////////////////////////////////////////////////////////////////////////

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////LOGIC HELPERS///////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function getWelcomeMessage
 * @description Select a welcome message at random and inject the members id into the message
 * @param {String} joined member id of the user who joined
 */
function getWelcomeMessage(joined){
    const messageInstance = Config.welcomes[genNumber(0, Config.welcomes.length-1)]
    let returnable = messageInstance.message.replace("[NAME]", `<@${joined}>`);
    Log(SERVICENAME, `Selected channel message with id: ${messageInstance.id}`,"INFO");
    return returnable;
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export default{
    init
}