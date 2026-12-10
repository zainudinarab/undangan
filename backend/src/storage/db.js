'use strict';

var fs = require('fs');
var path = require('path');
var env = require('../config/env');
var seedData = require('./seed-data');

/**
 * Lapisan abstraksi database koleksi `users`, `groups`, dan `guests`.
 * Default: file JSON lokal di `backend/data/*.json` (tanpa setup database).
 * Opsional (Firebase): set USE_FIRESTORE=true dan `firebase-admin` terpasang
 * untuk membaca/menulis langsung ke Cloud Firestore.
 */
var firestoreDb = null;

function ensureFirestore() {
  if (!env.USE_FIRESTORE) return null;
  if (firestoreDb) return firestoreDb;
  try {
    var admin = require('firebase-admin');
    if (!admin.apps.length) admin.initializeApp();
    firestoreDb = admin.firestore();
    return firestoreDb;
  } catch (err) {
    console.warn('[db] firebase-admin tidak tersedia, fallback ke file JSON lokal:', err.message);
    return null;
  }
}

function ensureDataDir() {
  if (!fs.existsSync(env.DATA_DIR)) {
    fs.mkdirSync(env.DATA_DIR, { recursive: true });
  }
}

function filePathFor(collectionName) {
  return path.join(env.DATA_DIR, collectionName + '.json');
}

function readJsonCollection(collectionName) {
  ensureDataDir();
  var file = filePathFor(collectionName);
  if (!fs.existsSync(file)) return null;
  var raw = fs.readFileSync(file, 'utf8');
  return JSON.parse(raw);
}

function writeJsonCollection(collectionName, rows) {
  ensureDataDir();
  var file = filePathFor(collectionName);
  var tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(rows, null, 2), 'utf8');
  fs.renameSync(tmp, file);
}

function generateId(prefix) {
  return (
    prefix +
    '_' +
    Date.now().toString(36) +
    '_' +
    Math.random().toString(36).slice(2, 7)
  );
}

async function getCollection(name) {
  var fsDb = ensureFirestore();
  if (fsDb) {
    var snap = await fsDb.collection(name).get();
    return snap.docs.map(function (doc) {
      return Object.assign({ id: doc.id }, doc.data());
    });
  }
  return readJsonCollection(name) || [];
}

async function setCollection(name, rows) {
  var fsDb = ensureFirestore();
  if (fsDb) {
    var batch = fsDb.batch();
    var existing = await fsDb.collection(name).get();
    var keepIds = {};
    rows.forEach(function (row) {
      keepIds[row.id] = true;
      batch.set(fsDb.collection(name).doc(row.id), row);
    });
    existing.docs.forEach(function (doc) {
      if (!keepIds[doc.id]) batch.delete(doc.ref);
    });
    await batch.commit();
    return;
  }
  writeJsonCollection(name, rows);
}

async function ensureInitialized() {
  var users = await getCollection('users');
  if (!users || users.length === 0) {
    users = seedData.buildUsersSeed();
    await setCollection('users', users);
  }

  var groups = await getCollection('groups');
  var guests = await getCollection('guests');
  if ((!groups || groups.length === 0) && (!guests || guests.length === 0)) {
    var seed = seedData.buildGuestSeed();
    await setCollection('groups', seed.groups);
    await setCollection('guests', seed.guests);
  }
}

module.exports = {
  generateId: generateId,
  ensureInitialized: ensureInitialized,
  getCollection: getCollection,
  setCollection: setCollection,
};
