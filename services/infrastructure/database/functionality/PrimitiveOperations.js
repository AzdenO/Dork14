/**
 * @module PrimitiveOperations
 * @description Module encapsulating functions that use the most basic mongo API operations as a single source of maintainability incase of API updates
 * @auhtor AzdenO
 */
import NoDocumentFoundError from "../errors/NoDocumentFoundError.js";
import GeneralOperationFailureError from "../errors/GeneralOperationFailureError.js";

//define globals
let Client = null;
let Log = null;
let SERVICENAME = "Database Operations";
/////////////////////////////////////////////////////////////////////////////////////
/**
 * @function injectClient
 * @description setter method to inject client and logger dependency
 * @param {MongoClient} client
 */
function injectRequirements(client,log) {
    Client = client;
    Log = log;
}
/////////////////////////////////////////////////////////////////////////////////////
/**
 * @function getDocument
 * @description get a document, providing a string value for the db, collection and document property to identify it by
 * @returns {Promise<void>}
 */
async function getDocument(db, collection, propertyName, propertyValue) {
    Log(SERVICENAME, "Document fetch in progress", "INFO")
    const dbRef =  await Client.db(db);
    const collectionRef = await dbRef.collection(collection);
    let result = null;
    try{
        result = await collectionRef.findOne({[propertyName]: propertyValue});
        if(result==null){
            Log(SERVICENAME, "No document was found","WARN");
            throw new Error();
        }else{
            Log(SERVICENAME, "Document found", "INFO");
            return result;
        }
    }catch(err){
        if(result==null){
            throw new NoDocumentFoundError(`No document in ${db} database and ${collection} collection was found with property name ${propertyName} and property value ${propertyValue}`);
        }
        Log(SERVICENAME, "Unexpected error occurred during document fetch, unable to resolve","ERROR");
        throw new GeneralOperationFailureError(`Unexpected error during document fetch, details:\n ${err.stack} \n Database:${db} \n Collection:${collection} \n Properties:${propertyName} ${propertyValue}`);
    }

}
/////////////////////////////////////////////////////////////////////////////////////
/**
 * @function sendDocument
 * @param db
 * @param collection
 * @returns {Promise<void>}
 */
async function sendDocument(db, collection, document) {
    Log(SERVICENAME, "Sending a document to the database","INFO");
    const dbRef =  await Client.db(db);
    const collectionRef = await dbRef.collection(collection);
    await collectionRef.insertOne(document);
}
////////////////////////////////////////////////////////////////////////////////////
/**
 * @function deleteDocument
 * @description delete a document from the database
 * @param {String} db db name as string
 * @param {String} collection collection name as string
 * @param {String} propertyName unique property name to identify document by
 * @param {String} propertyValue unique property value to identify document by
 * @returns {Promise<void>}
 */
async function deleteDocument(db, collection, propertyName, propertyValue) {
    Log(SERVICENAME, "deleting a document from the database","INFO");
    const dbRef =  await Client.db(db);
    const collectionRef = await dbRef.collection(collection);
    await collectionRef.deleteOne({[propertyName]: propertyValue});
}
///////////////////////////////////////////////////////////////////////////////////
/**
 * @function replaceDocument
 * @description replace a document that already exists
 * @param db
 * @param collection
 * @param propertyName
 * @param propertyValue
 * @param document
 * @returns {Promise<void>}
 */
async function replaceDocument(db, collection, propertyName, propertyValue, document,noMatchInsert=false) {
    Log(SERVICENAME, "replaceing a document on the database","INFO");
    const dbRef =  await Client.db(db);
    const collectionRef = await dbRef.collection(collection);
    await collectionRef.replaceOne(
        {[propertyName]: propertyValue},
        document,
        {upsert: noMatchInsert}
    );
}
///////////////////////////////////////////////////////////////////////////////////
async function getDistinct(db, collection, propertyName, noMatchInsert=false){
    Log(SERVICENAME, `Collecting all values from [${propertyName}] from all documents`,"INFO");
    const dbRef =  await Client.db(db);
    const collectionRef = await dbRef.collection(collection);
    let res = await collectionRef.find({},{
        projection:{
            code: 1,
            _id: 0
        }
    }).toArray();

    return res.filter(act => act.code!==undefined).map(act => act.code)
}
///////////////////////////////////////////////////////////////////////////////////
/**
 * @function getAllCollectionDocuments
 * @description Get every document from a specified database and collection
 * @returns {Promise<void>}
 */
async function getAllCollectionDocuments(db, collection){
    Log(SERVICENAME,`Fetching all documents from database ${db} and collection ${collection}`,"INFO");
    const dbRef =  await Client.db(db);
    const collectionRef = await dbRef.collection(collection);
    return  await collectionRef.find().toArray();
}
//////////////////////////////////////////////////////////////////////////////////
export default{
    injectRequirements,
    getDocument,
    sendDocument,
    deleteDocument,
    replaceDocument,
    getDistinct,
    getAllCollectionDocuments

}