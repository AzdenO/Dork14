/**
 * @module InteractionProcessor
 * @description Discord abstract that covers handling any logic concerning discord.js interaction objects
 * @author AzdenO
 */

//imports
import {MessageFlags} from 'discord.js';

//define globals
let Log;
let Resources;
let StandardReplies;
let SERVICENAME = "Interaction Processor";

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function init
 * @description initialise
 * @param {Log} log
 */
function init(log, resources){
    Resources = resources;
    StandardReplies = Resources.getStandardInteractionReplies();
    Log = log;
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function getInteractionType
 * @description Pass in a discord.js interaction object and get its type
 * @param {Interaction} interaction
 * @returns {"Command" | "Form" | "Button" | null} type The type of interaction
 */
function getInteractionType(interaction){

    try{
        if(interaction.isChatInputCommand()){
            return "Command"
        }
        if(interaction.isModalSubmit()){
            return "Form"
        }
        if(interaction.isButton()){
            return "Button"
        }
        return null;
    }catch(err){
        return null;
    }
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function getInteractionId
 * @description Get the customid of an interaction, more likely to be used when the interaction is a button press
 * @param {Interaction} interaction
 */
function getInteractionId(interaction){
    return interaction.customId
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function deferInteractionReply
 * @description Function to have the interaction reply deferred if processing could take longer than interaction lifespan defined by discord
 * @param {Interaction} interaction The discord.js interaction object received from an event
 * @param {boolean} ephemeral Boolean indicating whether only the command user can see the defer message
 * @returns {Promise<boolean>} True if successful, false if unsuccessful
 */
async function deferInteractionReply(interaction, ephemeral){
    Log(SERVICENAME,"Attempting to defer an interaction","INFO")
    try{
        await interaction.deferReply(
            {
                flags: ephemeral ? MessageFlags.Ephemeral : null,
            }
        )
        Log(SERVICENAME,"Interaction deferred successfully","INFO")
        return true;
    }catch(err){
        Log(SERVICENAME, "Could not defer interaction:\n"+err.message,"ERROR")
        return false;
    }
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function interactionReply
 * @description Reply to a discord interaction
 * @param {interaction} interaction
 * @param {{components?: any[], embeds?: any[], content: string, files?: any[]}} body The message body
 * @param {boolean} ephemeral boolean indicating if interaction caller is only user who can see reply
 * @returns {Promise<void>}
 */
async function interactionReply(interaction, body, ephemeral,deferred=false){
    body = {
        embeds: body.embeds ? body.embeds : null,
        content: body.content,
        flags: ephemeral ? MessageFlags.Ephemeral : null,
        files: body.files ? body.files : null,
    }

    if(deferred){
        await interaction.editReply(body)
    }else{
        await interaction.reply(body)
    }
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function getCommandName
 * @description simple function to retrieve an interactions command name, as long as it is a command interaction
 * @param {Interaction} interaction
 * @returns {String | null} the command name, or null if an error occured
 */
function getCommandName(interaction){
    try{
        return interaction.commandName
    }catch(err){
        Log(SERVICENAME,"Unexpected error when getting command name:\n"+err.message,"ERROR")
        return null
    }
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function getStringOptionValue
 * @description retrieve the value of a specified string option
 * @param {Interaction} interaction
 * @returns {String | null} The value of the selected option or null if no option or an error occured
 */
function getStringOptionValue(interaction,optionName){
    try{
        return interaction.options.getString(optionName)
    }catch(err){
        Log(SERVICENAME, "Error occurred in retrieving string option value\n\t"+err.stack, "INFO")
        return null
    }
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function getMemberSelection
 * @description Get the member object if the interaction is a command utilising the user selection option
 * @param {Interaction} interaction
 * @param {String} optionName The option id the commands option was assigned
 * @returns {Member | null}
 */
function getMemberSelection(interaction,optionName){
    try{
        return interaction.options.getMember(optionName)
    }catch(err){
        return null;
    }
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function getChannelSelection
 * @description Get the channel object if the interaction is a command utilising the channel selection option
 * @param {Interaction} interaction
 * @param {String} optionName The option id the commands option was assigned
 */
function getChannelSelection(interaction,optionName){
    try{
        return interaction.options.getChannel(optionName)
    }catch(err){
        return null;
    }
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function getCaller
 * @description Retrieve the discordID of the person who used the command
 * @param {Interaction} interaction
 * @returns {String | null} Discord ID or null if error occured
 */
function getCaller(interaction){
    return interaction.member.id;
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function getMember
 * @description Return the discord member object that initiated the interaction
 * @param interaction
 */
function getMember(interaction){
    return interaction.member;
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function getInteractionOrigin
 * @description Get the channelID of where the interaction originated
 * @param {Interaction} interaction
 */
function getInteractionOrigin(interaction){
    return interaction.channelId
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function getInteractionStringInput(interaction, stringName){
    return interaction.options.getString(stringName)
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function sendStandardReply
 * @param {Interaction} interaction
 * @param {"GenError" | "InvPerm"} standard String identifier of reply type
 * @param {boolean} deferred whether the reply was initially deferred
 */
async function sendStandardReply(interaction, standard, deferred=false){
    switch(standard){
        case "GenError":
            await interactionReply(interaction, {content: StandardReplies.unexpectedError}, true, deferred)
            break;
        case "InvPerm":
            await interactionReply(interaction, {content: StandardReplies.invalidPermissions}, true, deferred)
            break;
        default:
            break;
    }
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function getStringSelection(interaction, selectId){
    return interaction.fields.getStringSelectValues(selectId)[0]
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function getTextInput(interaction, textId){
    return interaction.fields.getTextInputValue(textId)
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function showForm(interaction,form){
    await interaction.showModal(form)
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export default{
    deferInteractionReply ,
    getInteractionType,
    getCommandName,
    getStringOptionValue,
    getCaller,
    getInteractionOrigin,
    interactionReply,
    getInteractionId,
    getMemberSelection,
    sendStandardReply,
    getChannelSelection,
    init,
    getInteractionStringInput,
    getMember,
    showForm,
    getTextInput,
    getStringSelection
}
