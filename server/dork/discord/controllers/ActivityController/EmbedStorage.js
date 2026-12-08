/**
 * @module EmbedStorage
 * @description deals with the creation of embeds relating to activities
 * @author AzdenO
 */

import Embeds from "./Embeds.json" with {type: "json"}
import GameDirectory from "../../../../../services/service/games/GameDirectory.js";
import ButtonGeneration from "../../abstracts/ButtonGeneration.js";

let Generator
let MembersInterface
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function injectAbstract(generator, members){
    Generator = generator;
    MembersInterface = members;
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function createActivityCard
 * @description create an activity card embed, action buttons and any necessary attachments
 * @param activity
 */
async function createActivityCard(activity){
    let embed = JSON.parse(JSON.stringify(Embeds.activity))
    embed.title = `Activity: ${GameDirectory.getGameName(activity.game)}`
    embed.fields[0].value = activity.title
    embed.fields[1].value = `<t:${activity.time}:F>
<t:${activity.time}:R>`
    embed.fields[2].value = activity.code
    embed.fields[3].value = activity.description

    let joinList = []
    for(const id of activity.joined){
        joinList.push(await MembersInterface.getDisplayName(await MembersInterface.getMember(id)))
    }
    embed.fields.push({
        name: `**Joined ${activity.joined.length}/${activity.maxJoin}:**`,
        value: `${joinList.join("\n")}`,
        inline: true
    });

    if(activity.type === "LEARN"){
        let learnList = []
        for(const id of activity.learners){
            learnList.push(await MembersInterface.getDisplayName(await MembersInterface.getMember(id)))
        }
        embed.fields.push({
            name: `**Learners ${activity.learners.length}/${activity.maxLearn}:**`,
            value: `${learnList.join("\n")}`,
            inline: true
        })
    }

    let altList = []
    for(const id of activity.alt){
        altList.push(await MembersInterface.getDisplayName(await MembersInterface.getMember(id)))
    }
    embed.fields.push({
        name: "**Reserves:**",
        value: `${altList.join("\n")}`,
        inline: true
    });

    return {
        embed: Generator.construct(embed.title, embed.description, embed.color, embed.fields),
        components: buildCardButtons(activity)
    }

}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
/**
 * @function buildCardButtons
 * @description build the buttons to be sent along with the embed
 */
function buildCardButtons(activity){

    let buttonRow1 = []
    let buttonRow2 = []

    buttonRow1.push(ButtonGeneration.buildButton(
        "Join",
        `Activity/Join/Normal/${activity.code}`,
        null
    ));
    if(activity.type === "LEARN"){
        buttonRow1.push(ButtonGeneration.buildButton(
            "Learner",
            `Activity/Join/Learner/${activity.code}`,
            null
        ))
    }
    buttonRow1.push(ButtonGeneration.buildButton(
        "Reserve",
        `Activity/Join/Alt/${activity.code}`,
        null
    ));
    buttonRow1.push(ButtonGeneration.buildButton(
        "Leave",
        `Activity/Leave/${activity.code}`,
        null
    ));
    buttonRow2.push(ButtonGeneration.buildButton(
        "Edit",
        `Activity/Edit/${activity.code}`,
        null
    ));
    buttonRow2.push(ButtonGeneration.buildButton(
        "Delete",
        `Activity/Delete/${activity.code}`,
        null
    ));
    buttonRow2.push(ButtonGeneration.buildButton(
        "Recur",
        `Activity/Recur/${activity.code}`,
        null
    ))

    return [ButtonGeneration.buildRow(buttonRow1), ButtonGeneration.buildRow(buttonRow2)];
}
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export default{
    createActivityCard,
    injectAbstract
}