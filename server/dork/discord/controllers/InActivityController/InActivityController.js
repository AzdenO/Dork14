/**
 * @module InActivityManagementController
 * @description controller to process and respond to events relating to analysing inactivity in the server and performing
 * purge actions
 * @author AzdenO
 */

//import any functionality local to this module
import CommandRegister from "./functionality/CommandRegister.js"
import EmbedStorage from "./functionality/EmbedStorage.js"
import MessageAnalysis from "./functionality/MessageAnalysis.js";

//import static abstracts
import ButtonGeneration from "../../abstracts/ButtonGeneration.js";
import ChannelWrapper from "../../abstracts/ChannelWrapper.js";

//define globals
let Resources = null;
let Client = null;
let Log = null;
let ServiceManager = null;
let DiscordEvents = null;
let Abstracts = null;
let SERVICE_NAME = "Inactivity Management";
let StandardReplies;
let Config;
let purgeInProgress = false;

//define cache variables
let purgeList = null;
let purgeVote = [];

///////////////////////////////////////////////////////////////////////////
/**
 * @function init
 * @description Provide controller module with necessary dependencies and perform any necessary logic before operations
 * @param resources
 * @param client
 * @param log
 * @param servicemanager
 * @param events
 * @param abstracts Discord abstract modules, such as for messaging, fetching channels, etc.
 */
async function init(resources, client, log, servicemanager, events, abstracts){
    Resources = resources;
    Client = client;
    Log = log;
    ServiceManager = servicemanager;
    Log = log;
    DiscordEvents = events;
    Abstracts = abstracts;
    Config = Resources.getInactivityConfig();
    StandardReplies = Resources.getStandardInteractionReplies();
    EmbedStorage.injectAbstract(Abstracts.EmbedGenerator);

    Log(SERVICE_NAME,"Linking events","INFO")
    linkEvents();

    Log(SERVICE_NAME, "Linking controller commands to application","INFO")
    await CommandRegister.loadCommands(Abstracts.CommandGenerator,Log, await configureDynamicDataCollection())
}
//////////////////////////////////////////////////////////////////////////
/**
 * @function linkEvents
 * @description link all discord events that lend to this modules purpose to necessary functions and logic
 */
function linkEvents(){

    //////////////////////////////////////////////////////////////////////
    /**
     * @controller InteractionCreated
     * @description controller to receive command interaction for an interaction creation
     */
    Client.on(DiscordEvents.InteractionCreate, async (interaction)=>{
        let caller = Abstracts.InteractionProcessor.getCaller(interaction);
        let origin = Abstracts.InteractionProcessor.getInteractionOrigin(interaction);
        let member = await Abstracts.Members.getMember(caller)
        if(Abstracts.InteractionProcessor.getInteractionType(interaction)==="Command"){
            await commandProcessor(interaction,origin,caller,member);
        }
        if(Abstracts.InteractionProcessor.getInteractionType(interaction)==="Button"){
            await buttonProcessor(interaction,origin,caller,member);
        }
    })
    //////////////////////////////////////////////////////////////////////
    /**
     * @controller GuildMemberRemove
     * @description Listen to when a member leaves or is removed from the server to clean up any configuration links
     */
    Client.on(DiscordEvents.GuildMemberRemove, async member =>{

    })
    //////////////////////////////////////////////////////////////////////
    /**
     * @controller ChannelDelete
     * @description Listen to when a channel is deleted to clean up any configuration links
     */
    Client.on(DiscordEvents.ChannelDelete, async channel =>{

    })
    //////////////////////////////////////////////////////////////////////

}
//////////////////////////////////////////////////////////////////////////
/**
 * @function commandProcessor
 * @description Function called when subscribed event is determined to be a command, checks whether the command is relevant to this controller and
 * dispatches handling to appropriate logic if so
 * @param interaction
 * @param {String} origin The channel id the interaction occured from
 * @param {String} caller The member id of the user who initiated the interaction
 * @param {Member} member Discord member object
 * @returns {Promise<void>}
 */
async function commandProcessor(interaction, origin, caller, member){
    try{
        if(member===null || caller===null || origin===null){
            throw new Error("Error fetching interaction properties")
        }

        switch(Abstracts.InteractionProcessor.getCommandName(interaction)){
            ////////////////////////////////////////////////////////////////////////////////////////////////////////////
            case "generatepurge":
                Log(SERVICE_NAME, `Command match found, executing logic for command {generatepurge}`,"INFO")
                if(Config.reportDestination!==null){
                    if(await ServiceManager.getSecurityService().verifyPermissionLevel({idval: caller, idType: "discord"},1)){
                        await Abstracts.InteractionProcessor.deferInteractionReply(interaction, true)
                        await generatePurge(interaction,Abstracts.InteractionProcessor.getStringOptionValue(interaction, "time_span"),member)
                    }else{
                        Log(SERVICE_NAME, `Security warning, user ${Abstracts.Members.getDisplayName(member)} attempted to generate a purge list`,"WARN");
                        await Abstracts.InteractionProcessor.sendStandardReply(interaction, "InvPerm")
                    }
                }else{
                    await Abstracts.InteractionProcessor.interactionReply(interaction,{
                        content: "No report channel has been set, use /setdestinationchannel to add one"
                    },
                    true
                    )
                }
                break;
            ////////////////////////////////////////////////////////////////////////////////////////////////////////////
            case "addanalysischannel":
                Log(SERVICE_NAME, `Command match found, executing logic for command {addanalysischannel}`,"INFO")
                if(await ServiceManager.getSecurityService().verifyPermissionLevel({idval: caller, idType: "discord"},1)){
                    await addAnalysisChannel(interaction, origin)
                }else{
                    Log(SERVICE_NAME, `Security warning, user ${Abstracts.Members.getDisplayName(member)} attempted to add a channel to the analysis list`,"WARN");
                    await Abstracts.InteractionProcessor.sendStandardReply(interaction, "InvPerm")
                }
                break;
            ////////////////////////////////////////////////////////////////////////////////////////////////////////////
            case "viewanalysischannels":
                Log(SERVICE_NAME, `Command match found, executing logic for command {viewanalysischannels}`,"INFO")
                if(await ServiceManager.getSecurityService().verifyPermissionLevel({idval: caller, idType: "discord"},1)){
                    await viewAnalysisChannels(interaction)
                }else{
                    Log(SERVICE_NAME, `Security warning, user ${Abstracts.Members.getDisplayName(member)} attempted to view current analysis channels`,"WARN");
                    await Abstracts.InteractionProcessor.sendStandardReply(interaction, "InvPerm")
                }
                break;
            ////////////////////////////////////////////////////////////////////////////////////////////////////////////
            case "setdestinationchannel":
                Log(SERVICE_NAME, `Command match found, executing logic for command {setdestinationchannel}`,"INFO")
                if(await ServiceManager.getSecurityService().verifyPermissionLevel({idval: caller, idType: "discord"},1)){
                    await setDestinationChannel(interaction, origin)
                }else{
                    Log(SERVICE_NAME, `Security warning, user ${Abstracts.Members.getDisplayName(member)} attempted to set inactivity destination channel`,"WARN");
                    await Abstracts.InteractionProcessor.sendStandardReply(interaction, "InvPerm")
                }
                break;
            ////////////////////////////////////////////////////////////////////////////////////////////////////////////
            case "addexception":
                Log(SERVICE_NAME, "Executing logic for command {addexception}","INFO")
                if(await ServiceManager.getSecurityService().verifyPermissionLevel({idval: caller, idType: "discord"},2)){
                    await addUserException(interaction)
                }else{
                    Log(SERVICE_NAME, `Security warning, user ${Abstracts.Members.getDisplayName(member)} attempted to add a user to the list of purge exemptions`,"WARN");
                    await Abstracts.InteractionProcessor.sendStandardReply(interaction, "InvPerm")
                }
                break;
            ////////////////////////////////////////////////////////////////////////////////////////////////////////////
            case "viewexemptions":
                Log(SERVICE_NAME, "Executing logic for command {viewexemptions}","INFO")
                if(await ServiceManager.getSecurityService().verifyPermissionLevel({idval: caller, idType: "discord"},2)){
                    await viewMemberExceptions(interaction)
                }else{
                    Log(SERVICE_NAME, `Security warning, user ${Abstracts.Members.getDisplayName(member)} attempted to view the list of purge exemptions`,"WARN");
                    await Abstracts.InteractionProcessor.sendStandardReply(interaction, "InvPerm")
                }
                break;
            ////////////////////////////////////////////////////////////////////////////////////////////////////////////
            case "remove_analysis_channel":
                Log(SERVICE_NAME, "Executing logic for command {remove_analysis_channel}","INFO")
                if(await ServiceManager.getSecurityService().verifyPermissionLevel({idval: caller, idType: "discord"},1)){
                    await removeAnalysisChannel(interaction)
                }else{
                    Log(SERVICE_NAME, `Security warning, user ${Abstracts.Members.getDisplayName(member)} attempted to remove a channel from the analysis list`,"WARN");
                    await Abstracts.InteractionProcessor.sendStandardReply(interaction, "InvPerm")
                }
                break
            ////////////////////////////////////////////////////////////////////////////////////////////////////////////
            case "remove_exemption":
                Log(SERVICE_NAME, "Executing logic for command {remove_exemption}","INFO")
                if(await ServiceManager.getSecurityService().verifyPermissionLevel({idval: caller, idType: "discord"},1)){
                    await removeMemberException(interaction)
                }else{
                    Log(SERVICE_NAME, `Security warning, user ${Abstracts.Members.getDisplayName(member)} attempted to remove a member from the exemption list`,"WARN");
                    await Abstracts.InteractionProcessor.sendStandardReply(interaction, "InvPerm")
                }
                break;
            ////////////////////////////////////////////////////////////////////////////////////////////////////////////
            default:
                break;
        }
    }catch(err){
        Log(SERVICE_NAME, "Encountered an error during logic handling:\n"+err.stack, "ERROR");
        Abstracts.InteractionProcessor.interactionReply(interaction, {content: StandardReplies.unexpectedError}, true)

    }
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function buttonProcessor
 * @description Function to handle dispatching events to aprropriate logic if the incoming interaction is a button press
 * @param {Interaction} interaction
 * @param {String} origin The channel id the interaction occured from
 * @param {String} caller The member id of the user who initiated the interaction
 * @param {Member} member Discord member object
 * @returns {Promise<void>}
 */
async function buttonProcessor(interaction, origin, caller, member){

    switch(Abstracts.InteractionProcessor.getInteractionId(interaction)){
        case "purge":
            Log(SERVICE_NAME, `Button press detected for purge`,"INFO")
            if(await ServiceManager.getSecurityService().verifyPermissionLevel({idval: caller, idType: "discord"},1)){
                await purge(interaction, caller)
            }else{
                Log(SERVICE_NAME, `Security warning, user ${Abstracts.Members.getDisplayName(member)} attempted to confirm a purge`,"WARN");
                await Abstracts.InteractionProcessor.sendStandardReply(interaction, "InvPerm")
            }
            break;
        default:
            break;
    }
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////LOGIC HANDLERS//////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function generatePurge
 * @description called by controller when event requirements meant. Searches all server channels within the provided timespan, and collates a list of those
 * who have not messaged in that span
 * @param {Interaction} interaction
 * @param {"1" | "2" | "3" | "4"} span
 * @param {Member} member Member of object of person who called the command
 * @returns {Promise<void>}
 */
async function generatePurge(interaction,span, member){
    Log(SERVICE_NAME, "Generating purge list, this is a heavy operation, completion time varies","WARN")
    try{
        const memberIds = await Abstracts.Members.getAllMemberIDs();
        if(memberIds===null){
            throw new Error("Error occured fetching server members")
        }
        let messages = []
        let unixspan = MessageAnalysis.spanConversion(span);
        for(let id of Config.analysisChannels){
            Log(SERVICE_NAME, `Fetching messages from channel with id ${id}`,"INFO")
            let fetched = await Abstracts.Messaging.fetchMessageSpan(id, unixspan)
            if(fetched!==null){
                messages = [...messages, ...fetched]
            }else{
                throw new Error("Error occured fetching messages from channel with id "+id)
            }
        }
        Log(SERVICE_NAME, `Messages collected, found ${messages.length}, beginning analysis`,"INFO")
        purgeList = MessageAnalysis.generatePurgeList(messages, memberIds, Config.userExceptions)
        Log(SERVICE_NAME, `Analysis complete, ${purgeList.length} members eligible for purge`,"INFO")
        let nameList = []
        for(const id of purgeList){
            let member = await Abstracts.Members.getMember(id)
            nameList.push(Abstracts.Members.getDisplayName(member))
        }
        Log(SERVICE_NAME, "Generating reply embeds","INFO");
        let purgeEmbeds = EmbedStorage.getPurgeReport(nameList);
        Log(SERVICE_NAME, "Generating button components","INFO");
        let interactionRow = ButtonGeneration.buildRow(
            [ButtonGeneration.buildButton(
                `PURGE ${nameList.length} MEMBERS`,
                "purge",
                null
                )
            ]
        )
        //send name list embeds
        for(const embed of purgeEmbeds){
            await Abstracts.Messaging.sendToChannel(
                {
                    content: "",
                    embeds: [embed.embed],
                    files: embed.attachments
                },
                Config.reportDestination
            )
        }
        //generate generation statistic embed
        const embedFinal = EmbedStorage.getPurgeReportFinal(
            messages.length,
            Config.analysisChannels.length,
            Config.userExceptions.length,
            nameList.length,
            Abstracts.Members.getDisplayName(member)

        )
        //send final statistic embed and interaction button
        await Abstracts.Messaging.sendToChannel(
            {
                content:"",
                embeds: [embedFinal.embed],
                components: [interactionRow],
                files: embedFinal.attachments
            },
            Config.reportDestination
        )
        await Abstracts.InteractionProcessor.interactionReply(interaction, {content: Config.interactionReplies.purgeReportGenerated}, true, true)
        Log(SERVICE_NAME,"Purge generation completed","INFO")
    }catch(err){
        Log(SERVICE_NAME, "Unable to complete purge generation:\n\t"+err.message,"INFO");
        await Abstracts.InteractionProcessor.sendStandardReply(interaction, "GenError", true)
    }
}
//////////////////////////////////////////////////////////////////////////
/**
 * @function purge
 * @description If a purge list exists in controller cache, use the list and remove all members from the server on that list, providing an initial DM
 * @returns {Promise<void>}
 */
async function purge(interaction, caller){
    if(purgeInProgress){
        Abstracts.InteractionProcessor.interactionReply(interaction,{
            content: "A purge is already underway"
        }, true)
        return;
    }
    let kicked = 0;
    let messaged = 0;
    Log(SERVICE_NAME,"Checking current confirmation numbers","INFO")
    if(purgeVote.length+1 < Config.purgeVote){
        Log(SERVICE_NAME, "Current numbers insufficient to enact purge","INFO")
        if(purgeVote.includes(caller)){
            Abstracts.InteractionProcessor.interactionReply(interaction,{
                    content: Config.interactionReplies.voteExists
                },
                false,
            )
        }else{
            purgeVote.push(caller);
            Abstracts.InteractionProcessor.interactionReply(interaction,{
                    content: Config.interactionReplies.voteIncrease+`${purgeVote.length}/${Config.purgeVote}`
                },
                false,
            )
        }
    }else{
        Log(SERVICE_NAME, "Confirmation requirements met, performing purge","INFO")
        Abstracts.InteractionProcessor.interactionReply(
            interaction,
            {
                content: Config.interactionReplies.purge
            },
            false,
        )
        purgeInProgress = true;
        Log(SERVICE_NAME, "This is a heavy operation, completion times vary","INFO")
        for(const id of purgeList){
            const member = await Abstracts.Members.getMember(id)
            const embed = EmbedStorage.getKickEmbed()
            await Abstracts.Messaging.sendToMember({
                embeds: [embed.embed],
                files: embed.attachments,
                content: ""
            },
            member
            )
            if(await Abstracts.Members.kickMember(
                    member,
                    "Kicked for Inactivity"
                )
            ){

            }else{

            }

        }
        purgeList = [];
        purgeVote = [];
        Log(SERVICE_NAME, "Purge completed","INFO")
    }
    purgeInProgress = false;
}
//////////////////////////////////////////////////////////////////////////
/**
 * @function addAnalysisChannel
 * @description add a channel ID to the list of channels to be anaylsed during purge generations
 * @param {Interaction} interaction
 * @param {channelID} channelID ID of channel to be added to analysis list
 * @returns {Promise<void>}
 */
async function addAnalysisChannel(interaction, channelID){
    Log(SERVICE_NAME,"Attempting to add interaction origin to the analysis list","INFO");
    for(let channel of Config.analysisChannels){
        if(channel === channelID){
            Abstracts.InteractionProcessor.interactionReply(interaction,{content: Config.interactionReplies.analysisChannelExists}, true)
            Log(SERVICE_NAME,"Channel already exists in list","INFO");
            return;
        }
    }
    Config.analysisChannels.push(channelID);
    if(Resources.overWriteConfig("inactivity")){
        Log(SERVICE_NAME,"Successfully added channel to analysis list","INFO");
        Abstracts.InteractionProcessor.interactionReply(interaction,{content: Config.interactionReplies.analysisChannelAdded}, true)
    }else{
        Log(SERVICE_NAME, "Unable to push channel to analysis list","INFO");
        Abstracts.InteractionProcessor.interactionReply(interaction, {content: Config.interactionReplies.analysisChannelError}, true)
    }
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function removeAnalysisChannel
 * @description Remove a channel from the list of channels to go under analysis when generating purge lists
 * @param {Interaction} interaction
 * @returns {Promise<void>}
 */
async function removeAnalysisChannel(interaction){
    let channel = new ChannelWrapper(
        Abstracts.InteractionProcessor.getChannelSelection(interaction, "channel"),
        Abstracts
    )
    Log(SERVICE_NAME, `Removing #${channel.getChannelName()} from analysis list`,"INFO");
    if(removeConfigInstance(channel.getChannelId(), true)){
        Abstracts.InteractionProcessor.interactionReply(
            interaction,
            {
                content: `#${channel.getChannelName()} ${Config.interactionReplies.channelRemoved}`,
            },
            true
        )
    }else{
        Abstracts.InteractionProcessor.interactionReply(
            interaction,
            {
                content: `#${channel.getChannelName()} ${Config.interactionReplies.noChannelExist}`
            },
            true
        )
    }
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function viewAnalysisChannels
 * @description Send back a list of all channels currently on the analysis list
 * @param {Interaction} interaction
 * @returns {Promise<void>}
 */
async function viewAnalysisChannels(interaction){
    Log(SERVICE_NAME, "Collating analysis channel list...","INFO");
    await Abstracts.InteractionProcessor.deferInteractionReply(interaction, true)
    let converted = [];
    let missed = [];
    try{
        for(let channel of Config.analysisChannels){
            let channelLow = await Abstracts.Messaging.getChannel(channel)
            if(channelLow != null){
                let channelWrapper = new Abstracts.ChannelWrapper(channelLow, Abstracts);
                converted.push(channelWrapper.getChannelName());
            }else{
                missed.push(channel);
            }
        }
        let replyEmbed = EmbedStorage.getAnalysisList(converted, missed);
        Log(SERVICE_NAME, "Generating reply embed...","INFO");
        await Abstracts.InteractionProcessor.interactionReply(
            interaction,
            {
                content: Config.interactionReplies.viewAnalysisChannels,
                embeds: [replyEmbed.embed],
                files: replyEmbed.attachments
            },
            true,
            true
        )
        Log(SERVICE_NAME, "Command execution completed","INFO")
    }catch(err){
        Log(SERVICE_NAME, `Unable to complete viewAnalysisChannel:\n${err.message}`, "ERROR");
        Abstracts.InteractionProcessor.interactionReply(interaction, {content: StandardReplies.unexpectedError}, true, true)
    }
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function setDestinationChannel
 * @description logic for setting the destination channel where this controller will post things such as reports and collations
 * @param {Interaction} interaction
 * @param {String} origin channel id of where the command was used
 * @returns {Promise<void>}
 */
async function setDestinationChannel(interaction, origin){
    Log(SERVICE_NAME, "Setting destination channel for controller activities","INFO");
    Config.reportDestination = origin;
    Resources.overWriteConfig("inactivity");
    Log(SERVICE_NAME, "Destination channel updated","INFO");
    Abstracts.InteractionProcessor.interactionReply(
        interaction,
        {
            content: "Changed the destination channel to this one"
        },
        true
    )
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function addUserException
 * @description Add a user to the list of purge exceptions
 * @param {Interaction} interaction
 * @returns {Promise<void>}
 */
async function addUserException(interaction){
    Log(SERVICE_NAME, "Attempting to add selected user to exception list","INFO");
    try{
        if(Config.userExceptions.length+1>Config.userExceptionMax){
            Abstracts.InteractionProcessor.interactionReply(
                interaction,
                {
                    content: `${Config.userExceptionMax} ${Config.interactionReplies.memberExceptionFull}`
                },
                true
            )
            return;
        }
        await Abstracts.InteractionProcessor.deferInteractionReply(interaction, true)
        let selected = Abstracts.InteractionProcessor.getMemberSelection(interaction, "member")
        if(selected!==null){
            if(!Config.userExceptions.includes(Abstracts.Members.getMemberId(selected))){
                Config.userExceptions.push(Abstracts.Members.getMemberId(selected));
                Resources.overWriteConfig("inactivity");
                Log(SERVICE_NAME, "Member added to exception list successfully","INFO");
                Log(SERVICE_NAME, "Updating removal command to reflect configuration change","INFO");
                if(await CommandRegister.loadRemoveExemption((await configureDynamicDataCollection()).exemptionList, true)){
                    Log(SERVICE_NAME, "Command updated", "INFO")
                    Abstracts.InteractionProcessor.interactionReply(
                        interaction,
                        {
                            content: `${Abstracts.Members.getDisplayName(selected)} ${Config.interactionReplies.memberException}`
                        },
                        true,
                        true
                    )
                }else{
                    Abstracts.InteractionProcessor.sendStandardReply(interaction, "GenError", true);
                }
            }else{
                Log(SERVICE_NAME, "Member already exists on list","INFO");
                Abstracts.InteractionProcessor.interactionReply(
                    interaction,
                    {
                        content: `${Abstracts.Members.getDisplayName(selected)} ${Config.interactionReplies.memberExceptionExists}`
                    },
                    true,
                    true
                )
            }
        }else{
            throw new Error("Member could not be retrieved from interaction")
        }
    }catch(err){
        Log(SERVICE_NAME, `Error occured processing command\n\t${err.message}`, "ERROR");
        Abstracts.InteractionProcessor.sendStandardReply(interaction, "GenError", true)
    }
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function removeMemberException
 * @description Remove a member from the list of current exceptions
 * @param {Interaction} interaction
 * @returns {Promise<void>}
 */
async function removeMemberException(interaction){
    await Abstracts.InteractionProcessor.deferInteractionReply(interaction, true)
    let memberid = Abstracts.InteractionProcessor.getStringOptionValue(interaction, "member");
    let member = await Abstracts.Members.getMember(memberid);
    Log(SERVICE_NAME, `Removing ${Abstracts.Members.getDisplayName(member)} from exemption list`,"INFO");
    if(removeConfigInstance(Abstracts.Members.getMemberId(member), false)){
        Log(SERVICE_NAME, "Member removed from list","INFO");
        Log(SERVICE_NAME, "Updating removal command to reflect configuration change","INFO");
        if(await CommandRegister.loadRemoveExemption((await configureDynamicDataCollection()).exemptionList, true)){
            Abstracts.InteractionProcessor.interactionReply(
                interaction,
                {
                    content: `${Abstracts.Members.getDisplayName(member)} ${Config.interactionReplies.exceptionRemoved}`,
                },
                true,
                true
            )
        }else{
            Log(SERVICE_NAME, "Unable to update command","ERROR");
            Abstracts.InteractionProcessor.sendStandardReply(interaction, "GenError", true)
        }
    }else{
        Abstracts.InteractionProcessor.interactionReply(
            interaction,
            {
                content: `${Abstracts.Members.getDisplayName(member)} ${Config.interactionReplies.noExceptionExist}`
            },
            true,
            true
        )
    }
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function viewMemberExceptions
 * @description return an embed with the current list of members on the exception list
 * @param interaction
 * @returns {Promise<void>}
 */
async function viewMemberExceptions(interaction){
    Log(SERVICE_NAME, "Collating member exemptions list...","INFO");
    await Abstracts.InteractionProcessor.deferInteractionReply(interaction, true)
    let converted = [];
    let missed = [];//array to hold ids where a member object could not be retrieved for them
    try{
        for(let memberid of Config.userExceptions){
            let memberLow = await Abstracts.Members.getMember(memberid);
            if(memberLow != null){
                converted.push(Abstracts.Members.getDisplayName(memberLow));
            }else{
                missed.push(memberid);
            }
        }

        let replyEmbed = EmbedStorage.getExemptionView(converted,missed);
        Log(SERVICE_NAME, "Generating reply embed...","INFO");
        await Abstracts.InteractionProcessor.interactionReply(
            interaction,
            {
                content: "",
                embeds: [replyEmbed.embed],
                files: replyEmbed.attachments
            },
            true,
            true
        )
        Log(SERVICE_NAME, "Command execution completed","INFO")
    }catch(err){
        Log(SERVICE_NAME, `Unable to complete viewMemberExceptions:\n${err.message}`, "ERROR");
        Abstracts.InteractionProcessor.sendStandardReply(interaction,"GenError", true);
    }
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
//////////////////////////////////////////////LOGIC HELPERS/////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function configureDynamicDataCollection
 * @description generate an object compatible with the command generator so it can load dynamic data commands
 * @returns {Promise<{exemptionList:{name: String, value: String}[], analysisList:{name: String, value: String}[]} | null>}
 */
async function configureDynamicDataCollection(){
    let exemptionlist = [];
    let analysislist = [];
    try{
        for(let exemption of Config.userExceptions){
            exemptionlist.push({
                name: Abstracts.Members.getDisplayName(await Abstracts.Members.getMember(exemption)),
                value: exemption
            });
        }
        for(let channel of Config.analysisChannels){
            let channelWrapped = new Abstracts.ChannelWrapper(await Abstracts.Messaging.getChannel(channel),Abstracts);
            analysislist.push({
                name: channelWrapped.getChannelName(),
                value: channel
            });
        }
        return {
            exemptionList: exemptionlist,
            analysisList: analysislist,
        }
    }catch(err){
        Log(SERVICE_NAME, "Error in dynamic command data generation:\n\t"+err.message, "ERROR");
        return null;
    }
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function removeConfigInstance(id, list){
    let propName
    if(list){
        propName = "analysisChannels"
    }else{
        propName = "userExceptions"
    }
    const index = Config[propName].indexOf(id)
    if(index!==-1){
        Config[propName].splice(index, 1);
    }else{
        return false;
    }
    Resources.overWriteConfig("inactivity");
    return true;
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

export default{
    init
}