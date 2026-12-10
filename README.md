# Dork-14: Production ready Discord Application (V0.9.1)

Dork-14 is a Node.JS codebase integrating the Discord.JS API to process and respond to distinct server interactions. It utilises MongoDB and its associated JS driver for persistent data storage in MongoDB's Atlas cloud database

Its use is only appropriate for a single server, and does not have the capability to listen to multiple servers at once. It has been designed and developed for full-time use in the **Skill Issues Inc.** gaming community. The codebase can be connected to a different discord application environment however, as well as a different MongoDB atlas account through interchanging specific variables in the .env file. You can find the .env templete at the root of the codebase as well as descriptions of expected values

## Future Updates and Maintenance

This project is designed with CI/CD in mind and is highly extensible. A controller-based design pattern is utilised for incoming discord events/interactions. Controllers are encapsulated into different service points such as "ActivityController" for managing and creating server activities, or "Inactivity Controller" for analysing member activity and generating "purge lists".

Future updates will come regularly as new features are added, and you can find a list of current planned features below:

- User ticketing creation, handling and management
- Moderation Management including message filtering, "Trouble Tracking", Activity Bans and more
- Member Count Channel
- Server Leaderboards (more information at a later date)
- Server Member levelling system
- Bungie.net integration

