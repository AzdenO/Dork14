/**
 * @module NewMemberController
 * @description Controller for new member discord event
 * @author AzdenO
 */

//import functionality modules
import CommandRegister from "./CommandRegister.js"
import GamesDirectory from "../../../../../services/service/games/GameDirectory.js"
import FormStorage from "./FormStorage.js";
import FormEvaluator from "./FormEvaluator.js";
import {genCode} from "../../../../../services/utilities/random/RandomGenerator.js"
import gameDirectory from "../../../../../services/service/games/GameDirectory.js";
import EmbedStorage from "./EmbedStorage.js";
import OwnerVerification from "./OwnerVerification.js";
import TaskManager from "./TaskManager.js";
import MessageWrapper from "../../abstracts/MessageWrapper.js";

//define globals
let Resources = null;
let Client = null;
let Log = null;
let ServiceManager = null;
let ActivityDatabase = null;
let DiscordEvents = null;
let Abstracts;
let Config;
let managedChannels = []
let SERVICENAME = "Activity Management"
////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function init
 * @description Provide controller module with necessary dependencies and perform any necessary logic before operations
 * commence
 */
async function init(resources, client, log, servicemanager, events, abstracts){
    Resources = resources;
    Client = client;
    Log = log;
    Config = Resources.getActivityConfig()
    ServiceManager = servicemanager;
    ActivityDatabase = servicemanager.getDatabaseManager();
    DiscordEvents = events;
    Abstracts = abstracts;
    FormEvaluator.init(Abstracts)
    EmbedStorage.injectAbstract(Abstracts.EmbedGenerator, Abstracts.Members)
    OwnerVerification.injectRequirements(ServiceManager.getDatabaseManager(), ServiceManager.getSecurityService(), Log)
    Log(SERVICENAME, "Initialising internal task manager...","INFO");
    collateManagedChannels()

    Log(SERVICENAME, "Linking events...","INFO");
    linkEvents();
    Log(SERVICENAME, "Linking controller commands...","INFO");
    CommandRegister.loadCommands(Abstracts.CommandGenerator, Log, GamesDirectory.getGamesList(), await ActivityDatabase.getAllActivityIDs())
    await TaskManager.init(Abstracts, ServiceManager, deleteActivity, Log, collatePlayersList, EmbedStorage)
}
////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function linkEvents
 * @description link all discord events that lend to this modules purpose to necessary functions and logic
 */
function linkEvents(){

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
            Log(SERVICENAME, "Checking for command match...","INFO");
            await commandProcessor(interaction,origin,member, caller);
        }

        if(Abstracts.InteractionProcessor.getInteractionType(interaction)==="Form"){
            Log(SERVICENAME,"Checking for modal match...","INFO");
            await formProcessor(interaction,origin,member, caller);
        }

        if(Abstracts.InteractionProcessor.getInteractionType(interaction)==="Button"){
            Log(SERVICENAME, "Checking for button match...","INFO");
            await buttonProcessor(interaction,origin,member, caller);
        }
    });
    ///////////////////////////////////////////////////////////////////////////////////
    /**
     * @controller MessageCreate
     * @description Listen to when messages are sent in the server to check if they were delivered to any of the managed channels
     */
    Client.on(DiscordEvents.MessageCreate, async (message)=>{
        await manageChannels(message)
    });
    ///////////////////////////////////////////////////////////////////////////////////
}
///////////////////////////////////////////////////////////////////////////////////////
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
async function commandProcessor(interaction, origin, member, caller){
    switch(Abstracts.InteractionProcessor.getCommandName(interaction)){
        ////////////////////////////////////////////////////////////////////////////////////////////////////////////////

        case "learner_event":
            Log(SERVICENAME, "Command recieved for learner event creation","INFO");
            await createActivityForm(true, interaction, caller, Abstracts.InteractionProcessor.getStringOptionValue(interaction, "game"));
            break;
        ////////////////////////////////////////////////////////////////////////////////////////////////////////////////

        case "normal_event":
            Log(SERVICENAME, "Command recieved for learner event creation","INFO");
            await createActivityForm(false, interaction, caller, Abstracts.InteractionProcessor.getStringOptionValue(interaction, "game"));
            break;
        ////////////////////////////////////////////////////////////////////////////////////////////////////////////////
        case "card_destination":
            Log(SERVICENAME, "Command received for card destination management","INFO");
            if(await ServiceManager.getSecurityService().verifyPermissionLevel({idval: caller, idType: "discord"},1)){
                await createDestinationForm(interaction,Abstracts.InteractionProcessor.getStringOptionValue(interaction, "game"));
            }else{
                Log(SERVICENAME, `Security warning, user ${Abstracts.Members.getDisplayName(member)} attempted to change card destinations`,"WARN");
                await Abstracts.InteractionProcessor.sendStandardReply(interaction, "InvPerm")
            }
            break
        case "remove_player":
            Log(SERVICENAME, "Command Received for player removal","INFO");
            if(await ServiceManager.getSecurityService().verifyPermissionLevel({idval: caller, idType: "discord"},2)){
                await sendPlayerRemovalForm(interaction, Abstracts.InteractionProcessor.getStringOptionValue(interaction, "activity"));
            }else{
                Log(SERVICENAME, `Security warning, user ${Abstracts.Members.getDisplayName(member)} attempted to remove a player from an activity`,"WARN");
                await Abstracts.InteractionProcessor.sendStandardReply(interaction, "InvPerm")
            }
            break;
        ////////////////////////////////////////////////////////////////////////////////////////////////////////////////

        default:
            //
    }
}
///////////////////////////////////////////////////////////////////////////////////////
/**
 * @function buttonProcessor
 * @description Function to handle dispatching events to aprropriate logic if the incoming interaction is a button press
 * @param {Interaction} interaction
 * @param {String} origin The channel id the interaction occured from
 * @param {String} caller The member id of the user who initiated the interaction
 * @param {Member} member Discord member object
 * @returns {Promise<void>}
 */
async function buttonProcessor(interaction, origin, member, caller){
    let route = FormEvaluator.routeParser(interaction)//abstracted ROUTEEVALUATOR required

    if(route.destination==="Activity"){
        switch(route.intent){
            case "Edit":
                Log(SERVICENAME, `Activity edit request from user with ID ${caller} and activity ${route.params[0]}`,"INFO");
                await createEditForm(interaction, route.params[0], caller)
                break
            case "Join":
                Log(SERVICENAME, `Activity join request from ${caller} for activity ${route.params[1]} to join as ${route.params[0]}`,"INFO");
                await Abstracts.InteractionProcessor.deferInteractionReply(interaction, true)
                await joinActivity(interaction, route.params[1], caller, route.params[0]);
                break
            case "Delete":
                Log(SERVICENAME, `Activity deletion request from user with ID ${caller} and activity ${route.params[0]}`,"INFO");
                await Abstracts.InteractionProcessor.deferInteractionReply(interaction, true)
                await deleteActivity(interaction, route.params[0], caller);
                break
            case "Leave":
                Log(SERVICENAME, `Leave request recieved from user with ID ${caller} for activity ${route.params[0]}`,"INFO");
                await Abstracts.InteractionProcessor.deferInteractionReply(interaction, true)
                await removeFromActivity(interaction, route.params[0],caller, member, false)
                break
            case "Recur":
                break
            default:
                break
        }
    }
}
//////////////////////////////////////////////////////////////////////////////////////
/**
 * @function formProcessor
 * @description Function to handle dispatching events tied to when discord modals are submitted
 * @param interaction interaction object the form is tied to
 * @param origin the channel id the form was submitted from
 * @param member the member object of the person who submitted the form
 * @param caller the member id of the person who submitted the form
 * @returns {Promise<void>}
 */
async function formProcessor(interaction, origin, member, caller){
    let route = FormEvaluator.routeParser(interaction);

    if(route.destination==="Activity"){
        switch(route.intent){

            //////////////////////////////////////////////////////////////////////////////
            case "Create":
                Log(SERVICENAME, "Form match for activity creation","INFO");
                await Abstracts.InteractionProcessor.deferInteractionReply(interaction, true)//creating an activity could take longer than interaction TTL
                await createActivity(interaction, route.params[0],route.params[1],caller, member)
                break
            //////////////////////////////////////////////////////////////////////////////
            case "Destination":
                Log(SERVICENAME, "Form match for card destination management","INFO");
                await setCardDestination(interaction, route.params[0], FormEvaluator.getDropdownSelection(interaction, "card-type"), origin)
                break
            /////////////////////////////////////////////////////////////////////////////
            case "Edit":
                Log(SERVICENAME, "Form match card activity edit","INFO");
                await Abstracts.InteractionProcessor.deferInteractionReply(interaction, true)
                await editActivity(interaction, route.params[0])
                break
            ////////////////////////////////////////////////////////////////////////////
            case "Removal":
                Log(SERVICENAME, "Form match for player removal","INFO");
                await Abstracts.InteractionProcessor.deferInteractionReply(interaction, true)
                await adminPlayerRemoval(interaction, route.params[0])
                break
            ///////////////////////////////////////////////////////////////////////////
            default:
                break
            ///////////////////////////////////////////////////////////////////////////

        }
    }
}
//////////////////////////////////////////////////////////////////////////////////////
/**
 * @function createActivity
 * @param {boolean} learn indicator as to whether this was a call for a learner activity or not
 * @param {Interaction} interaction discord interaction object
 * @param {String} caller discord id of the member who called the command
 * @returns {Promise<void>}
 */
async function createActivityForm(learn, interaction, caller, gameCode){
    let form = FormStorage.getCreationForm(learn, gameCode);
    Log(SERVICENAME, "Sending activity creation form to caller","INFO")
    await Abstracts.InteractionProcessor.showForm(interaction, form)
    Log(SERVICENAME, "Form successfully sent","INFO")
}
/////////////////////////////////////////////////////////////////////////////////////
/**
 * @function createDestinationForm
 * @description create and send back the form used to set game card destination channels
 * @param {Interaction} interaction the interaction the destination command call is tied to
 * @param {String} gameCode The game to set card destinations for
 * @returns {Promise<void>}
 */
async function createDestinationForm(interaction,gameCode){
    let form = FormStorage.getDestinationForm(gameCode);
    Log(SERVICENAME, "Sending card destination form to caller","INFO")
    await Abstracts.InteractionProcessor.showForm(interaction, form)
    Log(SERVICENAME, "Form successfully sent","INFO")
}
////////////////////////////////////////////////////////////////////////////////////
/**
 * @function createEditForm
 * @description create and send an activity edit form to a user
 * @param {interaction} interaction
 * @param {String} actId The ID of the activity to edit
 * @returns {Promise<void>}
 */
async function createEditForm(interaction, actId,caller){
    Log(SERVICENAME, "Verifiying edit request...","INFO");
    const verified = await OwnerVerification.verifyActivityRequest(actId,caller);
    if(verified===1){
        Log(SERVICENAME, `Sending edit form for activity ${actId} to user with ID ${caller}`,"INFO");
        Log(SERVICENAME, "Requesting activity from database","INFO");
        let activity = await ServiceManager.getDatabaseManager().getActivity(actId);
        if(activity){
            const form = FormStorage.getEditForm(actId, activity.title, activity.description, activity.inputTime)
            Log(SERVICENAME, "Sending form to user...", "INFO")
            await Abstracts.InteractionProcessor.showForm(interaction, form)
            Log(SERVICENAME, "Form successfully sent","INFO");
        }else{
            Log(SERVICENAME, "Database failed to fetch activity", "ERROR");
            await Abstracts.InteractionProcessor.interactionReply(interaction, {
                content: Config.controllerReplies.editErr
            }, true)
        }
    }else{
        verificationFailure(verified,interaction, false)
    }
}
////////////////////////////////////////////////////////////////////////////////////
/**
 * @function setCardDestination
 * @description set the destination channel for game cards of a selected type (learner/normal)
 * @param {Interaction} interaction The interaction object the form submission is tied to
 * @param {String} gamecode The game to set a destination for
 * @param {"LEARNER" || "NORMAL"} type The type of card to set a destination for
 * @returns {Promise<void>}
 */
async function setCardDestination(interaction, gamecode, type, channelid){
    Log(SERVICENAME, `Setting card destination for game with code ${gamecode} and card type ${type}`,"INFO");
    Config.cardDestinations[gamecode][type] = channelid;
    if(Resources.overWriteConfig("activity")){
        if(!managedChannels.includes(channelid)){
            managedChannels.push(channelid);
        }
        await Abstracts.InteractionProcessor.interactionReply(interaction,{
            content: Config.controllerReplies.destSet
        }, true)
        Log(SERVICENAME, "Successfully updated card destination","INFO");
    }else{
        await Abstracts.InteractionProcessor.interactionReply(interaction,{
            content: Config.controllerReplies.destSetFail
        }, true)
        Log(SERVICENAME, "Unable to set card destination", "ERROR");
    }
}
////////////////////////////////////////////////////////////////////////////////////
async function createActivity(interaction, gameCode, type,caller, member){
    let activity = {}
    let actCode = Abstracts.InteractionProcessor.getStringSelection(interaction, "activity-selection").split("/")[0]
    let actIndex = Abstracts.InteractionProcessor.getStringSelection(interaction, "activity-selection").split("/")[1]
    let actName = gameDirectory.getActivityName(gameCode, actCode, actIndex)
    Log(SERVICENAME, `Creating a new activity for ${GamesDirectory.getGameName(gameCode)} of type ${type}`,"INFO");

    if(Abstracts.InteractionProcessor.getTextInput(interaction, "description").length > 300){//enforce 300-character limit activity description
        Log(SERVICENAME, `User has exceeded description character limit: expected 300, got ${Abstracts.InteractionProcessor.getTextInput(interaction, "description").length}`,"WARN")
        await Abstracts.InteractionProcessor.interactionReply(interaction,{
            content: Config.controllerReplies.descLimit
        }, true, true);
        return;
    }

    if(FormEvaluator.getTime(interaction, "time").pass){//evaulate time

        //////////////////////////////////////////////////CONSTRUCT ACTIVITY OBJECT/////////////////////////////////////
        activity.time = FormEvaluator.getTime(interaction, "time").value//get time in unix milliseconds
        activity.inputTime = FormEvaluator.getTime(interaction, "time").input
        activity.code = genCode(5)//generate a unique 5-digit code to identify the activity
        activity.game = gameCode//get the unique game code
        activity.type = type//get the type of activity (learner/normal)
        activity.title = actName;//get the activities name and set it as the activities title
        activity.owner = caller;//set the owner of the activity to the one who is creating the activity
        activity.destination = Config.cardDestinations[gameCode][type]//set the destination channel of the activity
        activity.description = Abstracts.InteractionProcessor.getTextInput(interaction, "description");//set the activity description
        activity.joined = [caller];//create a joined list and add the activity creator to it
        activity.maxJoin = GamesDirectory.getActivityMaximum(actCode, gameCode);//set the maximum number of elements/players allowed in the join list
        activity.alt = [];//create the alt list
        ///////////////////////LEARNER CONFIGURATION////////////////////////////////////////////////////////////////////

        if(type==="LEARN"){
            activity.learners = []
            const learnNum = Abstracts.InteractionProcessor.getTextInput(interaction, "num_learn");
            if(learnNum >= activity.maxJoin){
                Log(SERVICENAME, "Number of learners given exceeds or is equal to activities maximum player count", "ERROR");
                await Abstracts.InteractionProcessor.interactionReply(interaction, {
                    content: Config.controllerReplies.wrongLearnNum
                }, true, true)
                return;
            }else{
                activity.maxLearn = learnNum
                activity.maxJoin = activity.maxJoin - activity.maxLearn;
            }
        }
        //////////////////////////////////////////UPLOAD ACTIVITY TO DATABASE AND DISCORD///////////////////////////////

        let content = await EmbedStorage.createActivityCard(activity)//construct the activity embed
        Log(SERVICENAME, "Sending activity to destination channel...","INFO");

        let res = await Abstracts.Messaging.sendToChannel(
            {
                content: "",
                embeds: [content.embed.embed],
                components: content.components,
                files: content.embed.attachments
            },
            activity.destination
        )
        if(res){//if the card message was succesfully sent
            Log(SERVICENAME, "Activity card sent to destination channel...","INFO");
            activity.messageId = res.id
            let dbres = await ServiceManager.getDatabaseManager().createActivity(activity)
            if(dbres){
                Log(SERVICENAME, "Activity sent to database","INFO");
                await CommandRegister.loadRemovePlayer(await ServiceManager.getDatabaseManager().getAllActivityIDs(), true)
                await TaskManager.scheduleActivityTasks(activity)
                await Abstracts.InteractionProcessor.interactionReply(interaction, {
                    content: `Activity created, find it at <#${activity.destination}>`
                }, true, true);
            }else{
                Log(SERVICENAME, "Activity could not be sent to database, deleting card message...","ERROR");
                await Abstracts.InteractionProcessor.interactionReply(interaction,{
                    content: Config.controllerReplies.uploadErr
                }, true, true)
                await Abstracts.Messaging.deleteMessage(activity.messageId, activity.destination)
                Log(SERVICENAME, "Card message deleted successfully","INFO");
            }
        }else{//if the card message couldnt be sent
            Log(SERVICENAME, "Activity could not be sent to destination channel","ERROR");
            await Abstracts.InteractionProcessor.interactionReply(interaction,{
                content: Config.controllerReplies.msgErr
            }, true, true)
        }



        ////////////////////////////////////////////////////////////////////////////////////////////////////////////////
    }else{
        Log(SERVICENAME, "Incorrect time entered by user, card creation cannot continue", "WARN");
        await Abstracts.InteractionProcessor.interactionReply(interaction,{
            content: FormEvaluator.getTime(interaction, "time").value
        }, true, true)
    }
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function deleteActivity
 * @Description delete an activity from the database as well as discord
 * @param {Interaction | null} interaction The discord interaction the request came from
 * @param {String} actId The ID of the activity to delete
 * @param {String} caller The Discord ID of the person making the request
 * @param {boolean} override boolean indicator as to whether it is an internal deletion request or whether the request comes from user interaction
 * @returns {Promise<void>}
 */
async function deleteActivity(interaction, actId, caller, override=false){
    Log(SERVICENAME, "Verifiying request...", "INFO");
    const verified = await OwnerVerification.verifyActivityRequest(actId, caller, override)
    if(verified===1){
        Log(SERVICENAME, "Proceeding with activity deletion...","INFO");
        const activity = await ServiceManager.getDatabaseManager().getActivity(actId)
        if(activity){
            Log(SERVICENAME, "Deleting discord message embed...","INFO");
            try{
                await Abstracts.Messaging.deleteMessage(activity.messageId, activity.destination)
            }catch (e) {
                Log(SERVICENAME, "Activity message does not exist","INFO");
            }
            Log(SERVICENAME, "Message deleted successfully, deleting database entry...","INFO");
            if(await ServiceManager.getDatabaseManager().deleteActivity(actId)){
                await CommandRegister.loadRemovePlayer(await ServiceManager.getDatabaseManager().getAllActivityIDs(), true)
                Log(SERVICENAME, `Activity deletion completed for activity ${actId}`,"INFO");
                TaskManager.cancelActivityTasks(activity.code)
                if(!override){
                    await Abstracts.InteractionProcessor.interactionReply(interaction, {
                        content: Config.controllerReplies.actDel
                    }, true, true);
                }
            }else{
                Log(SERVICENAME, "Database failure, request cannot be completed","WARN");
                if(!override){
                    await Abstracts.InteractionProcessor.interactionReply(interaction,{
                        content: Config.controllerReplies.delErr
                    }, true, true)
                }
            }
        }else{
            Log(SERVICENAME, "Database failure, request cannot be completed","WARN");
            if(!override){
                await Abstracts.InteractionProcessor.interactionReply(interaction,{
                    content: Config.controllerReplies.delErr
                }, true, true)
            }
        }
    }else{
        await verificationFailure(verified, interaction);
    }
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function editActivity
 * @description Edit an existing activity from a form submission
 * @param interaction
 * @param {String} actId ID of activity to edit
 * @returns {Promise<void>}
 */
async function editActivity(interaction, actId){
    Log(SERVICENAME, `Beginning update for activity with ID ${actId}`,"INFO");
    let activity = await ServiceManager.getDatabaseManager().getActivity(actId)
    if(activity){//if the database found the activity

        if(FormEvaluator.getTime(interaction, "time").pass){//if the time on the card is of the correct format
            activity.time = FormEvaluator.getTime(interaction, "time").value
            activity.inputTime = FormEvaluator.getTime(interaction, "time").input
            activity.title = Abstracts.InteractionProcessor.getTextInput(interaction, "title")
            activity.description = Abstracts.InteractionProcessor.getTextInput(interaction, "description")
            Log(SERVICENAME, "Replacing activity on database...","INFO");
            if(await ServiceManager.getDatabaseManager().updateActivity(actId, activity)){
                let newCard = await EmbedStorage.createActivityCard(activity);
                let res = await Abstracts.Messaging.editMessage(
                    activity.messageId,
                    activity.destination,
                    {
                        components: newCard.components,
                        files: newCard.embed.attachments,
                        embeds: [newCard.embed.embed],
                        content:""
                    }
                )
                if(res){
                    Log(SERVICENAME, "Card message updated successfully!","INFO");
                    await TaskManager.rescheduleActivityJobs(activity.code)
                    await Abstracts.InteractionProcessor.interactionReply(interaction, {
                        content: Config.controllerReplies.edit
                    }, true, true);
                }else{
                    Log(SERVICENAME, "Failed to update activity message", "INFO");
                    await Abstracts.InteractionProcessor.interactionReply(interaction,{
                        content: Config.controllerReplies.editErr
                    }, true, true)
                }
            }else{
                Log(SERVICENAME, "Activity could not be updated", "ERROR");
                await Abstracts.InteractionProcessor.interactionReply(interaction, {
                    content: Config.controllerReplies.editErr
                }, true, true);
            }
        }else{
            Log(SERVICENAME, "Incorrect time entered by user, activity edit cannot continue", "WARN");
            await Abstracts.InteractionProcessor.interactionReply(interaction,{
                content: FormEvaluator.getTime(interaction, "time").value
            }, true, true)
        }
    }else{
        Log(SERVICENAME, "Database failure, request cannot be completed","WARN");
        await Abstracts.InteractionProcessor.interactionReply(interaction,{
            content: Config.controllerReplies.editErr
        }, true, true)
    }
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function joinActivity
 * @description join an activity
 * @param interaction
 * @param actId
 * @param caller
 * @param joinMethod
 * @returns {Promise<void>}
 */
async function joinActivity(interaction,actId, caller, joinMethod){
    Log(SERVICENAME, "Processing join request...","INFO");
    let joinList;
    let listMax;
    switch(joinMethod){
        case "Normal":
            joinList = "joined";
            listMax = "maxJoin";
            break;
        case "Learner":
            joinList = "learners";
            listMax = "maxLearn";
            break;
        case "Alt":
            joinList = "alt";
            break;
        default:
            return;
    }
    let activity = await ServiceManager.getDatabaseManager().getActivity(actId);
    if(activity){

        //If the targeted join list already includes the caller/user
        if(activity[joinList].includes(caller)){
            Log(SERVICENAME, `Caller with ID ${caller} is already on the activity as ${joinMethod}`,"INFO");
            Abstracts.InteractionProcessor.interactionReply(interaction, {
                content: `Silly you. You're already on there as a ${joinMethod}`
            }, true, true);
            return;
        }
        //if joining the join list exceeds its maximum and is not the alt list
        if(activity[joinList].length+1 > activity[listMax] && joinList !== "alt"){
            Log(SERVICENAME, "Joining list will exceed list maximum", "WARN");
            Abstracts.InteractionProcessor.interactionReply(interaction,{
                content: Config.controllerReplies.joinFull
            });
            return;
        }
        removePlayerFromLists(activity, caller);//make sure they arent on any other of the activities join lists
        activity[joinList].push(caller);
        if(await ServiceManager.getDatabaseManager().updateActivity(actId, activity)){//if updating the activity on the database is successfull
            const newCard = await EmbedStorage.createActivityCard(activity);
            let res = await Abstracts.Messaging.editMessage(
                activity.messageId,
                activity.destination,
                {
                    components: newCard.components,
                    files: newCard.embed.attachments,
                    embeds: [newCard.embed.embed],
                    content:""
                }
            )
            if(res){//if the updated embed is sent successfully
                Log(SERVICENAME, "Activity updated successfully!","INFO");
                await TaskManager.rescheduleActivityJobs(activity.code)
                Abstracts.InteractionProcessor.interactionReply(interaction, {
                    content: `Lovely stuff, I've popped you on the card as ${joinMethod}.\n\n Make sure to get there on time or let someone on the card know if you can't`
                }, true, true);
            }else{//if the embed isnt updated
                Log(SERVICENAME, "Unable to update card message","ERROR");
                Abstracts.InteractionProcessor.interactionReply(interaction, {
                    content: Config.controllerReplies.joinErr
                }, true, true);
            }
        }else{
            Log(SERVICENAME, "Database failure, request cannot be completed","WARN");
            await Abstracts.InteractionProcessor.interactionReply(interaction,{
                content: Config.controllerReplies.joinErr
            }, true, true)
        }


    }else{
        Log(SERVICENAME, "Database failure, request cannot be completed","WARN");
        await Abstracts.InteractionProcessor.interactionReply(interaction,{
            content: Config.controllerReplies.joinErr
        }, true, true)
    }
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function removeFromActivity
 * @description function for removing a player from an activity. Can be called either from a button press by a user, or through an admin command and form submission
 * to remove players from activities
 * @param interaction
 * @param actId
 * @param caller
 * @param admin
 * @returns {Promise<void>}
 */
async function removeFromActivity(interaction,actId, caller, member, admin=false){
    Log(SERVICENAME, `Removing player with ID ${caller} from activity with ID ${actId}`,"INFO");
    let activity = await ServiceManager.getDatabaseManager().getActivity(actId);
    if(activity){
        Log(SERVICENAME, "Activity found, removing player from lists...","INFO");
        removePlayerFromLists(activity, caller);
        Log(SERVICENAME, "Updating database entry...","INFO");
        if(ServiceManager.getDatabaseManager().updateActivity(actId, activity)){
            const newCard = await EmbedStorage.createActivityCard(activity);
            let res = await Abstracts.Messaging.editMessage(
                activity.messageId,
                activity.destination,
                {
                    components: newCard.components,
                    files: newCard.embed.attachments,
                    embeds: [newCard.embed.embed],
                    content:""
                }
            )
            if(res){//if the updated embed is sent successfully
                Log(SERVICENAME, "Activity updated successfully!","INFO");
                TaskManager.cancelPlayerNotification(actId, caller)
                Abstracts.InteractionProcessor.interactionReply(interaction, {
                    content: admin ? `Removed [${await Abstracts.Members.getDisplayName(member)}] from activity with ID ${actId}` : Config.controllerReplies.leave
                }, true, true);
            }else{//if the embed isnt updated
                Log(SERVICENAME, "Unable to update card message","ERROR");
                Abstracts.InteractionProcessor.interactionReply(interaction, {
                    content: admin ? Config.controllerReplies.remErr : Config.controllerReplies.levErr
                }, true, true);
            }

        }else{
            Log(SERVICENAME, "Database failure, request cannot be completed","WARN");
            await Abstracts.InteractionProcessor.interactionReply(interaction,{
                content: admin ? Config.controllerReplies.remErr : Config.controllerReplies.levErr
            }, true, true)
        }
    }else{
        Log(SERVICENAME, "Database failure, request cannot be completed","WARN");
        await Abstracts.InteractionProcessor.interactionReply(interaction,{
            content: admin ? Config.controllerReplies.remErr : Config.controllerReplies.levErr
        }, true, true)
    }
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function adminPlayerRemoval
 * @description function called on player removal form submission to extract some work from the form before calling the usual player removal function
 * @param interaction
 * @param actId
 * @returns {Promise<void>}
 */
async function adminPlayerRemoval(interaction, actId){
    const selection = Abstracts.InteractionProcessor.getStringSelection(interaction, "player")
    const member = await Abstracts.Members.getMember(selection);
    await removeFromActivity(interaction, actId, selection,member ,true)
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function sendPlayerRemovalForm
 * @description send the player removal form to a user who called the player removal command
 */
async function sendPlayerRemovalForm(interaction, actId){
    Log(SERVICENAME, `Sending player removal form for activity ${actId}`,"INFO");
    let activity = await ServiceManager.getDatabaseManager().getActivity(actId);
    if(activity){
        let playerList = await collatePlayersList(activity);
        let form = FormStorage.getPlayerRemovalForm(playerList, actId);
        await Abstracts.InteractionProcessor.showForm(interaction, form);
    }else{
        Log(SERVICENAME, "Database failure, request cannot be completed","WARN");
        await Abstracts.InteractionProcessor.interactionReply(interaction,{
            content: Config.controllerReplies.remFormErr
        }, true, true)
    }
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function manageChannels
 * @description function called when a message is sent in a channel so the controller can check if the message was sent in any of the card destination channels
 * @param msg
 * @returns {Promise<void>}
 */
async function manageChannels(msg){
    let message = new MessageWrapper(msg)
    if(managedChannels.includes(message.getChannel())){
        if(!(await ServiceManager.getSecurityService().verifyPermissionLevel({idval: message.getAuthorId(), idType: "discord"}, -1))){
            if(message.getAuthorId()!== process.env.BOTID){
                await message.delete()
            }
        }
    }

}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function verificationFailure
 * @description function that handles interaction replies and logging entries when owner verification either fails or returns lack of permission
 * @param {0 | 2} verificationResponse
 * @param interaction
 * @returns {Promise<void>}
 */
async function verificationFailure(verificationResponse, interaction, deferred=true){
    if(verificationResponse === 0){
        Log(SERVICENAME, "Request rejected","WARN");
        await Abstracts.InteractionProcessor.interactionReply(interaction, {
            content: Config.controllerReplies.invPer
        }, false, deferred)
    }
    if(verificationResponse===2){
        Log(SERVICENAME, "Owner Verification could not be completed", "WARN");
        await Abstracts.InteractionProcessor.interactionReply(interaction,{
            content: Config.controllerReplies.delErr
        }, true, deferred)
    }
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function removePlayerFromLists
 * @description remove a player from an activity by checking every list
 * @param activity
 * @param {String} player DiscordID of the player
 */
function removePlayerFromLists(activity, player){
    const lists = ["learners","joined","alt"]
    for(const list of lists){
        try{
            activity[list] = activity[list].filter(joined => joined !== player)
        }catch(e){
            //learner list may not exist, but we dont want that missing property to affect the function
        }
    }
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function collatePlayersList
 * @description
 * @param activity
 */
async function collatePlayersList(activity){
    let lists = ["learners","joined","alt"]
    let playerList = []
    for(const list of lists){
        try{
            for(const player of activity[list]){
                playerList.push(
                    {
                        name: await Abstracts.Members.getDisplayName(await Abstracts.Members.getMember(player)),
                        id: player
                    }
                )
            }
        }catch(e){
            //learner list may not exist, but we dont want that missing proeprty to affect the function
        }
    }
    return playerList;
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function collateManagedChannels
 * @description collate a list of all card destination channels
 * @returns {Promise<void>}
 */
function collateManagedChannels(){
    for(const game of Object.values(Config.cardDestinations)){
        for(const actType of Object.values(game)){
            managedChannels.push(actType)
        }
    }
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export default{
    init
}