/**
 * @module EmbedGeneration
 * @description Abstraction module that provides discord-compatible embeds to be sent in interaction replies or messages
 * @author AzdenO
 */

//import discord modules
import {AttachmentBuilder, EmbedBuilder} from "discord.js"

//declare globals
let Log;
let Resources;
let Config;
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function init
 * @description initialise
 * @param {Log} log logging function
 * @param {Resources} resources Resource singleton
 */
function init(log, resources){
    Log = log;
    Resources = resources;
    Config = Resources.getEmbedConfig();
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function construct
 * @description construct a discord compatible embed
 * @param {String} title
 * @param {String} description
 * @param {number} colour
 * @param {{name: String, value: String, inline: boolean}[]} fields
 */
function construct(title, description, colour, fields, author=null){
    const logo = getStandardLogo()
    const embed = new EmbedBuilder(
        {
            title: title,
            description: description,
            color: colour,
            fields: fields,
            author: author ? author : {},
            footer: getStandardFooter("attachment://logo")
        }
    )
    embed.setThumbnail("attachment://logo")
    return {
        embed: embed,
        attachments: [logo]
    }
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function getStandardImage
 * @description Retrieve the standard logo to be used in embebs
 */
function getStandardLogo(){
    return new AttachmentBuilder(Config.brandingDirectory+Config.logoImage,{
        name: "logo"
    });

}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function getStandardFooter
 * @description Retrieve the standard footer component for embeds
 */
function getStandardFooter(icon_text){
    let footer = JSON.parse(JSON.stringify(Config.standardFooter))
    footer.iconURL = icon_text
    return footer;
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export default{
    init,
    construct
}