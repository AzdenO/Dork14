export default class NoDocumentFoundError extends Error{
    constructor(message) {
        super();
        this.message = message;
        this.code = "DOC_NONE"
    }
}