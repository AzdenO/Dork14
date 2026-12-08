/**
 * @module MessageAnalysis
 * @description Module to encapsule message analysis algorithms
 * @author AzdenO
 */
////////////////////////////////////////////////////////////////////////////
/**
 * @function spanConversion
 * @description convert number value into an appropriate date range
 * @param {1 | 2 | 3 | 4} span Span number value
 */
function spanConversion(span){
    let date = new Date();
    date.setMonth(date.getMonth()-Number(span));
    return date.getTime();
}
////////////////////////////////////////////////////////////////////////////
/**
 * @function generatePurgeList
 * @description Generate a list of member ids where a message from them cannot be found in the provided list of messages
 * @returns {String[]} A list of member ids that are eligible for purging
 */
function generatePurgeList(messages, memberids, exceptionList){
    let activityFound = []//empty list to be filled with ids where a message by them has been found in the message list
    for(const message of messages){
        if(!activityFound.includes(message.getAuthorId())){
            activityFound.push(message.getAuthorId())
        }
    }
    let inactive = memberids.filter(
        id => !activityFound.includes(id)
    )
    return removeExceptions(exceptionList, inactive)
}
////////////////////////////////////////////////////////////////////////////
/**
 * @function removeExceptions
 * @description remove user ids that exist in the exception list from the purge list
 */
function removeExceptions(exceptionList, purgeList){
    const result = purgeList.filter(member => !exceptionList.includes(member));
    return result;
}
////////////////////////////////////////////////////////////////////////////
export default{
    spanConversion,
    generatePurgeList,
}