const User = require("../models").User;
const Match = require("../models").Match;
const Event = require("../models").Event;
const userController = require("./user");
const Sequelize = require('sequelize');
const Op = Sequelize.Op;

function validateEmail(email) {
  var re = /^(([^<>()[\]\\.,;:\s@\"]+(\.[^<>()[\]\\.,;:\s@\"]+)*)|(\".+\"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;
  return re.test(email);
}

let userAttributes = ['userId', 'email'];
let matchAttributes = ['userId', 'codeId'];
let eventAttributes = ['codeId', 'name', 'webUrl', 'eventDate'];

module.exports = {
  /// ----------------
  /// ---- CREATE ----
  /// ----------------
  //Create User by Email (or fetch if exists)
  createUser(req, res) {
    return userController.create(req, res);
  },
  createMatch(req, res) {
    if (isNaN(req.body.userId) || isNaN(req.body.codeId)) {
      /// Body Is Invalid
      return res.status(400).send({ success: false, message: "Error. userId and codeId must be a number" })
    }
    /// Body Valid -> Try To Find User
    return User.findOne({
      where: { userId: req.body.userId }, 
      attributes: userAttributes
    })
    .then(user => {
      if (!user) {
        /// User Not Found
        return res.status(404).send({ success: false, message: "Error. User Not Found" });
      }
      /// User Found -> Try to Find Event
      return Event.findOne({
        where: { codeId: req.body.codeId }, 
        attributes: eventAttributes 
      })
      .then(event => {
        if (!event) {
          /// Event Not Found
          return res.status(404).send({ success: false, message: "Error. Event Not Found" });
        }
        /// Event Found -> Try To Create Match
        return Match.findOrCreate({ 
          where: req.body, 
          attributes: matchAttributes
        })
        .then(match => {
          /// Match Created
          let isCreated = match[1];
          let statusMessage = isCreated ? 'Successfully created a match entity. Event Attached' : 'Successfully found the match entity. Event was Attached';
          let status = (isCreated ? 201 : 200);
          res.status(status).send({ success: true, message: statusMessage, data: event });
        })
        /// Create Match Error
        .catch(error => res.status(400).send({ success: false, message: "Error. Can't Create match", data: error }));
      })
      /// Fetch Event Error
      .catch(error => res.status(400).send({ success: false, message: "Error. Can't get event", data: error }));
    })
    /// Fetch User Error
    .catch(error => res.status(400).send({ success: false, message: "Error. Can't Get User", data: error }));
  },
  /// ----------------
  /// ----- GET ------
  /// ----------------
  // Get All Users
  listOfEventsForUser(req, res) {
    if (isNaN(req.params.userId)) {
      /// Parameters Is Invalid
      return res.status(400).send({ success: false, message: "Error. userId must be a number" })
    }
    /// Body Valid -> Try To Find User
    return User.findOne({
      where: { userId: req.params.userId }, 
      attributes: userAttributes
    })
    .then(user => {
      if (!user) {
        /// User Not Found
        return res.status(404).send({ success: false, message: "Error. User Not Found" });
      }
      /// User Found -> Try to Get All Matches
      return Match.findAll({ 
        where: { userId: req.params.userId }, 
        attributes: matchAttributes
      })
      .then(match => {
        if (!match) {
          /// Matches Not Found
          return res.status(404).send({ success: false, message: "Error. Match Not Found" });
        }
        /// Matches Found -> Try Get Events
        let eventsCodeIds = match.map(matchElement => matchElement.codeId);
        return Event.findAll({ 
          where: { codeId: { [Op.or]: eventsCodeIds }}, 
          attributes: eventAttributes 
        })
        /// Events Found
        .then(events => res.status(200).send({ success: true, message: "Fetched Successfully", data: events }))
        /// Fetch Events Error
        .catch(error => res.status(400).send({ success: false, message: "Error. Can't get Events", data: error }));
      })
      /// Fetch Matches Error
      .catch(error => res.status(400).send({ success: false, message: "Error. Can't Get Matches", data: error }));
    })
    /// Fetch User Error
    .catch(error => res.status(400).send({ success: false, message: "Error. Can't get user", data: error }));
  },
};
