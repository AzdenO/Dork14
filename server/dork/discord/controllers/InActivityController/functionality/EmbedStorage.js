/**
 * @module EmbedStorage
 * @description Module for constructing embeds for the InactivityController. Utilises the discord abstract EmbedGeneration for lower level
 * interaction with discord js
 * @author AzdenO
 */

//imports
import Embeds from "./Embeds.json" with {type: "json"}
import DorkTime from "../../../../../../services/utilities/time/Time.js"
import chunk from "lodash.chunk"

//declare globals
let EmbedGenerator;

///////////////////////////////////////////////////////////////////////////////////////
/**
 * @function injectAbstract
 * @description setter function for passing in the discord abstract EmbedGenerator
 * @param {EmbedGeneration} embedgenerator
 */
function injectAbstract(embedgenerator){
    EmbedGenerator = embedgenerator;
}
///////////////////////////////////////////////////////////////////////////////////////
/**
 * @function getAnalysisList
 * @description get the embed that displays the full list of channels marked for purge analysis
 * @param {String[]} list List of analysis channel names
 * @param {String[]} missed List of member ids where a display name could not be fetched
 * @returns {Embed[]} embed(s) displaying the full analysis list
 */
function getAnalysisList(list, missed){
    let embed = JSON.parse(JSON.stringify(Embeds.analysisList))//create a copy, do not change the template via code
    embed.fields[0].value = list.join("\n");
    embed.fields[1].value = DorkTime.now("date-time:loose");
    if(missed.length >0){
        embed.fields[2].value = `Could not find channels from ${missed.length} id's:\n${missed.join("\n")}\n**These channels have been removed from the analysis list**`
    }
    return EmbedGenerator.construct(embed.title, embed.description, embed.colour, embed.fields)
}
///////////////////////////////////////////////////////////////////////////////////////
/**
 * @function getPurgeReport
 * @description get the embed(s) to display all members eligible for purging
 * @param {String[]} nameList List of display names
 * @return {Embed[]} embed(s) displaying the full purge list
 */
function getPurgeReport(nameList){
    let embed = JSON.parse(JSON.stringify(Embeds.purgeEmbed))
    let embeds = []
    let nameLists = chunk(nameList, 40);
    let counter=1
    for(const list of nameLists){
        embeds.push(EmbedGenerator.construct(
            `${embed.title} #${counter}`,
            list.join("\n"),
            embed.colour,
            embed.fields
        ))
        counter++;
    }
    return embeds;
}
///////////////////////////////////////////////////////////////////////////////////////
/**
 * @function kickEmbed
 * @description Embed to be sent to members who are kicked during purges
 * @returns {*}
 */
function getKickEmbed(){
    let embed = JSON.parse(JSON.stringify(Embeds.kickEmbed))
    return EmbedGenerator.construct(embed.title,embed.description,embed.colour,embed.fields)
}
///////////////////////////////////////////////////////////////////////////////////////
/**
 * @function getPurgeReportFinal
 * @description get the final statistic embed displayed as the last embed when sending purge generation report responses
 * @param {String} msgNum The number of messages analysed
 * @param {String} chlNum The number of channels analysed
 * @param {String} exmNum The number of member exemptions
 * @param {String} totNum The total number of people eligible for purge
 * @param {String} caller Display name of member who enacted generating a purge
 */
function getPurgeReportFinal(msgNum, chlNum, exmNum, totNum, caller){
    let embed = JSON.parse(JSON.stringify(Embeds.purgeFinal))
    embed.fields[0].value = chlNum;
    embed.fields[1].value = msgNum;
    embed.fields[2].value = exmNum;
    embed.fields[3].value = totNum;
    embed.author.name = caller;
    return EmbedGenerator.construct(
        embed.title,
        embed.description,
        embed.colour,
        embed.fields,
        embed.author,
    )
}
///////////////////////////////////////////////////////////////////////////////////////
/**
 * @function getExemptionView
 * @description Get an embed to display members currently on the purge exemption list
 */
function getExemptionView(nameList, missed){
    let embed = JSON.parse(JSON.stringify(Embeds.exceptionList));
    embed.fields[0].value = nameList.join("\n");
    embed.fields[1].value = DorkTime.now("date-time:loose");
    if(missed.length >0){
        embed.fields[2].value = `Could not find members from ${missed.length} id's:\n${missed.join("\n")}\n**These members have been removed from the exemption list**`
    }
    return EmbedGenerator.construct(embed.title, embed.description, embed.colour, embed.fields)

}
///////////////////////////////////////////////////////////////////////////////////////
export default{
    injectAbstract,
    getAnalysisList,
    getPurgeReport,
    getKickEmbed,
    getPurgeReportFinal,
    getExemptionView
}