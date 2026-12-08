/**
 * @module EmbedStorage
 * @description manages fetching response embeds for the new member controller
 * @author AzdenO
 */

//import json
import Embeds from "./Embeds.json" with {type: "json"}

//delcare globals
let EmbedGeneration;

///////////////////////////////////////////////////////////////////////////////
/**
 * @function injectAbstract
 * @description import the embed generation abstract module
 * @param generator
 */
function injectAbstract(generator){
    EmbedGeneration = generator;
}
///////////////////////////////////////////////////////////////////////////////
/**
 * @function getWelcomeEmbed
 * @description get the welcome embed that is delivered to new members via direct message
 */
function getWelcomeEmbed(){
    let embed = JSON.parse(JSON.stringify(Embeds.welcome));
    return EmbedGeneration.construct(
        embed.title,
        embed.description,
        embed.colour,
        embed.fields
    )
}
///////////////////////////////////////////////////////////////////////////////
/**
 * @function getViewMessages
 * @description get the embed for viewing all messages currently in the message bank
 * @param messages
 */
function getViewMessages(messages){
    let embed = JSON.parse(JSON.stringify(Embeds.viewMessages));
    let fieldValue = ""
    for(const message of messages){
        fieldValue += `**ID: ${message.id}**     **Message:** ${message.message}\n\n`
    }
    embed.fields[0].value = fieldValue;
    return EmbedGeneration.construct(
        embed.title,
        embed.description,
        embed.colour,
        embed.fields
    )

}
///////////////////////////////////////////////////////////////////////////////
export default{
    getWelcomeEmbed,
    injectAbstract,
    getViewMessages
}