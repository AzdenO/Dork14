/**
 * @module CommandGeneration
 * @description abstraction for generating commands
 * @author AzdenO
 */

import {SlashCommandBuilder, REST, Routes} from "discord.js";

//define globals
let Client;
let Log;
let SERVICENAME = "Command Generator";
let CommandsBuffer = [];
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function init
 * @description pass dependencies and initialise
 * @param {DiscordClient} client discord.js client instance that has already been connected to a gateway
 * @param {Log} log log function
 */
function init(client, log){
    Client = client;
    Log = log;
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function linkCommand
 * @description Function to link all commands in the command buffer to the bot, uploading them to the discord servers
 * @returns {Promise<boolean>} True if successful, false if unsuccessful
 */
async function linkCommands(){
    Log(SERVICENAME, `Linking ${CommandsBuffer.length} commands to Dork-14`,"INFO");
    try{
        Log(SERVICENAME,"Connecting to API command route and posting command","INFO")
        let RestAccess = new REST({version:"10"}).setToken(process.env.TOKEN);
        await RestAccess.put(
            Routes.applicationGuildCommands(process.env.CLIENTID,process.env.SERVERID),{body:CommandsBuffer}
        )
        Log(SERVICENAME,"Command posting successful","INFO")
        return true;
    }catch(err){
        Log(SERVICENAME,"An unexpected error occurred while trying to post commands:\n"+err.stack,"ERROR");
        return false;
    }
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function generateUserOptionCommand
 * @description Generate a command utilising passed parameters that will utilise discords user option, and then link the command to the bot instance
 * @returns {boolean} indicates whether the command was sucessfully generated and pushed to the buffer
 */
function generateUserOptionCommand(name, description, required, optionName, optionDescription){
    const command = new SlashCommandBuilder()
        .setName(name)
        .setDescription(description)
        .addUserOption(option =>
            option
                .setName(optionName)
                .setDescription(optionDescription)
                .setRequired(required)
        )
    CommandsBuffer.push(command.toJSON())
    return true;
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function generateStringOptionCommand
 * @description Generate a command that utilises a string option and link it to the bot instance
 * @param {String} name Command name
 * @param {String} description Command description
 * @param {Boolean} required Boolean describing if string option is a required element
 * @param {String} optionName Option identifier property to enable option value extraction
 * @param {String} optionDescription Description of option
 * @param {{name: String, value: String}[]} choices Object containing string options
 * @param {boolean} buffer Indicator whether to store command result in load buffer or to return the command
 * @returns {boolean} true if successful, false if unsuccessful
 */
function generateStringOptionCommand(name, description, required, optionName, optionDescription, choices,buffer=true){
    const command = new SlashCommandBuilder()
        .setName(name)
        .setDescription(description)
        .addStringOption(
            option => option
                .setName(optionName)
                .setDescription(optionDescription)
                .addChoices(...choices)
                .setRequired(required)
        )
    if(buffer){
        CommandsBuffer.push(command.toJSON())
    }else{
        return command.toJSON();
    }
    return true;
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function generateSimpleCommand(name, description){
    const command = new SlashCommandBuilder()
        .setName(name)
        .setDescription(description)

    CommandsBuffer.push(command.toJSON())
    return true;
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function generateStringInputCommand(name, description, optionName, optionDescription, required){
    const command = new SlashCommandBuilder()
        .setName(name)
        .setDescription(description)
        .addStringOption(option =>
            option
                .setName(optionName)
                .setDescription(optionDescription)
                .setRequired(required)
        )
    CommandsBuffer.push(command.toJSON())
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function generateChannelOptionCommand(name, description, optionName, optionDescription, required){
    const command = new SlashCommandBuilder()
        .setName(name)
        .setDescription(description)
        .addChannelOption(
            option => option
                .setName(optionName)
                .setDescription(optionDescription)
                .setRequired(required)
        )
    CommandsBuffer.push(command.toJSON())
    return true;
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function updateCommand
 * @description rather than "post", this function can replace a specific command already on the discord API
 * @param {JSON} command Discord compatible command JSON
 * @param {String} commandName Name of command to update
 * @returns {Promise<boolean>} indicative of update success
 */
async function updateCommand(command, commandName){
    Log(SERVICENAME, `Updating command {${commandName}}...`,"INFO");
    try{
        const commandID = await getCommandID(commandName)
        if(commandID===null || commandID === undefined){
            throw new Error("Command ID fetch failure")
        }
        let RestAccess = new REST({version:"10"}).setToken(process.env.TOKEN);
        await RestAccess.patch(
            Routes.applicationGuildCommand(
                process.env.CLIENTID,
                process.env.SERVERID,
                commandID
            ),
            {
                body: command
            }
        )
        Log(SERVICENAME, "Command updated successfully","INFO");
        return true;
    }catch(err){
        Log(SERVICENAME, `Command update failed:\n\t${err.message}`,"ERROR");
        return false;
    }
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function getCommandID
 * @description get a commands ID on the API from its name
 * @param {String} commandName name of command
 * @returns {String | null} the commands id or null if no command with that name exists
 */
async function getCommandID(commandName){
    let RestAccess = new REST({version:"10"}).setToken(process.env.TOKEN);
    const commands = await RestAccess.get(
        Routes.applicationGuildCommands(process.env.CLIENTID, process.env.SERVERID),
    )
    const commandID = commands.find(cmd => cmd.name === commandName)?.id ?? null;
    if(!commandID){
        Log(SERVICENAME, `Command {${commandName}} not found, can not retrieve ID`,"ERROR");
    }else{
        return commandID;
    }
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export default{
    init,
    generateStringOptionCommand,
    generateUserOptionCommand,
    generateSimpleCommand,
    linkCommands,
    generateChannelOptionCommand,
    generateStringInputCommand,
    updateCommand
}