const express = require("express");
const router = express.Router();

const { getFields } = require("../controllers/fieldscontroller");

router.get("/", getFields);

module.exports = router;
