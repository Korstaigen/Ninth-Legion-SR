/**
 * Everything guild-specific lives here so it is easy to edit.
 * NOTE: raid / slot / class / priority values are stored as plain text in the
 * database, so renaming an existing raid will not rename old rows.
 */

export const GUILD = {
  name: 'Ninth Legion',
  tagline: 'Loot Priorities & Hard Reserves',
  credit: 'Built by Tessia Frostfire',
}

/** Raids offered in the submit form. Edit to match what exists on WoW Forever. */
export const RAIDS = [
  'Hyjal Summit',
  'Barrow Deeps',
  'Molten Core',
  "Onyxia's Lair",
  'Blackwing Lair',
  "Zul'Gurub",
  'Ruins of Ahn\u2019Qiraj',
  'Temple of Ahn\u2019Qiraj',
  'Naxxramas',
]

export const SLOTS = [
  'Head',
  'Neck',
  'Shoulders',
  'Back',
  'Chest',
  'Bracers',
  'Gloves',
  'Belt',
  'Legs',
  'Boots',
  'Ring',
  'Trinket',
  'Two-Handed Weapon',
  'Main Hand',
  'Off Hand',
  'Ranged',
  'Other',
]

export const CLASSES = [
  'Warrior',
  'Mage',
  'Priest',
  'Rogue',
  'Hunter',
  'Warlock',
  'Druid',
  'Paladin',
  'Shaman',
]

export type Priority = 'Low' | 'Medium' | 'High' | 'HR'

export const PRIORITIES: Priority[] = ['Low', 'Medium', 'High', 'HR']

/** Shown on the loot rules popup (first visit + "Loot System" button). */
export const LOOT_RULES: string[] = [
  'Week One:• MS > OS (Main Spec over Off Spec): Players rolling for gear that fits their active Main Spec get priority over players rolling for an Off Spec. Among players with the same spec priority, the highest /roll wins.',
  '+1: Everyone starts the run at +0. Once you win an item, you gain +1. Players with fewer items won (lower + count) get priority over players who already have a +1.',
  'Off-Spec Raiders: If asked to raid off-spec, declare your main spec before the raid.',
  'Role Upgrades: Leave healing upgrades to healers and DPS upgrades to DPS, even if an item has both stats. If there’s a dispute, a raid officer will call it. Be happy for whoever wins—we’re all one team!',
  
]

export const LOOT_RULES_GOAL = 'The goal is performance and consistency.'
