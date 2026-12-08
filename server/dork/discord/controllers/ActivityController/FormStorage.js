/**
 * @module FormStorage
 * @description module dealing with the creation of discord modals
 * @author AzdenO
 */

import {
    ModalBuilder,
    StringSelectMenuBuilder,
    StringSelectMenuOptionBuilder,
    LabelBuilder,
    TextInputBuilder,
    TextInputStyle
} from "discord.js";
import GameDirectory from "../../../../../services/service/games/GameDirectory.js";

/////////////////////////////////////////////////////////////////////////////
/**
 * @function getCreationForm
 * @description get the discord modal/form for creating a game activity card
 * @param {boolean} learn whether this form is to be used to create a learner event
 * @param {String} gameCode internal code for the game to create a card for
 */
function getCreationForm(learn, gameCode){
    const form = new ModalBuilder()
    form.setCustomId(`Activity/Create/${gameCode}/${learn ? "LEARN" : "NORMAL"}`)
    form.setTitle(`Create Activity Card: ${GameDirectory.getGameName(gameCode)}`)

    form.addLabelComponents(
        ...buildCreationFields(learn, GameDirectory.getGamesActivityList(gameCode))
    )

    return form;
}
////////////////////////////////////////////////////////////////////////////
/**
 * @function getDestinationForm
 * @description retrieve the form which is used to set card destinations for a game, allowing the caller to select "Learner cards" or "Normal Cards"
 * @param {String} gameCode the game code the caller wants to begin setting card destinations for
 * @returns {ModalBuilder}
 */
function getDestinationForm(gameCode){
    const form = new ModalBuilder()
    form.setCustomId(`Activity/Destination/${gameCode}`);
    form.setTitle(`Card Destinations: ${GameDirectory.getGameName(gameCode)}`)

    const selection = new StringSelectMenuBuilder()
    selection.setCustomId("card-type")
    selection.setRequired(true)
    selection.setPlaceholder("Select card type...")
    selection.addOptions(
        new StringSelectMenuOptionBuilder().setLabel("Learner Cards").setValue("LEARN"),
        new StringSelectMenuOptionBuilder().setLabel("Normal Cards").setValue("NORMAL"),
    )

    form.setLabelComponents(
        new LabelBuilder().setLabel("Card Type:").setStringSelectMenuComponent(selection)
    )

    return form;
}
/////////////////////////////////////////////////////////////////////////////
/**
 * @function getPlayerRemovalForm
 * @description get the discord modal for removing a player from a specific activity
 * @param playerList
 */
function getPlayerRemovalForm(playerList, actId){
    const form = new ModalBuilder()
    form.setCustomId(`Activity/Removal/${actId}`)
    form.setTitle(`Remove Player | ${actId}`)

    let options = []

    const selection = new StringSelectMenuBuilder()
    selection.setCustomId("player")
    selection.setRequired(true)
    selection.setPlaceholder("Select player...")

    for(const player of playerList){
        options.push(
            new StringSelectMenuOptionBuilder().setLabel(player.name).setValue(player.id)
        )
    }
    selection.addOptions(...options)

    form.setLabelComponents(
        new LabelBuilder().setLabel("Player:").setStringSelectMenuComponent(selection)
    )
    return form;
}
////////////////////////////////////////////////////////////////////////////
/**
 * @function getEditForm
 */
function getEditForm(actId, title, description, time){
    const form = new ModalBuilder()
    form.setCustomId(`Activity/Edit/${actId}`)
    form.setTitle(`Edit Activity: ${title} | ${actId}`);

    let fields = []

    let titleText = buildTextInputField("title", title, false, true).setValue(title)
    fields.push(new LabelBuilder().setLabel("Activity Title:").setTextInputComponent(titleText))

    let timeText = buildTextInputField("time", time, false, true).setValue(time)
    fields.push(new LabelBuilder().setLabel("Activity Time:").setTextInputComponent(timeText))

    let descText = buildTextInputField("description", description, true, true).setValue(description)
    fields.push(new LabelBuilder().setLabel("Activity Description:").setTextInputComponent(descText))

    form.setLabelComponents(...fields);
    return form;
}
////////////////////////////////////////////////////////////////////////////
/**
 * @function buildActivitySelection
 * @param data
 * @returns {StringSelectMenuBuilder}
 */
function buildActivitySelection(data){
    let options = []
    for(const selection of data){
        options.push(new StringSelectMenuOptionBuilder().setLabel(selection.label).setValue(selection.value))
    }
    const selection = new StringSelectMenuBuilder()
    selection.setCustomId("activity-selection");
    selection.setRequired(true);
    selection.setPlaceholder("Select an activity...");
    selection.addOptions(...options)

    return selection;
}
////////////////////////////////////////////////////////////////////////////
function buildTextInputField(field_id, placeholder, long, required){
    const text = new TextInputBuilder()
    text.setCustomId(field_id)
    text.setPlaceholder(placeholder)
    if(long){
        text.setStyle(TextInputStyle.Paragraph)
    }else{
        text.setStyle(TextInputStyle.Short)
    }
    text.setRequired(required)

    return text;
}
///////////////////////////////////////////////////////////////////////////
function buildCreationFields(learn, activities){
    let fields = []
    fields.push(new LabelBuilder().setLabel("Choose an activity from the game").setStringSelectMenuComponent(buildActivitySelection(activities)))

    let timeField = buildTextInputField("time", "", false, true)
    fields.push(new LabelBuilder().setLabel("Time-Date (DD/MM HH:MM TMZ)").setTextInputComponent(timeField))

    if(learn){
        let field = buildTextInputField("num_learn", "", false, true)
        fields.push(new LabelBuilder().setLabel("Set the number of learners allowed").setTextInputComponent(field))
    }

    let descField = buildTextInputField("description", "", true, true)
    fields.push(new LabelBuilder().setLabel("Set activity description").setTextInputComponent(descField))

    return fields;
}
//////////////////////////////////////////////////////////////////////////
export default{
    getCreationForm,
    getDestinationForm,
    getEditForm,
    getPlayerRemovalForm
}