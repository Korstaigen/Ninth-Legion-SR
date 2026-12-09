/**
 * Everything guild-specific lives here so it is easy to edit.
 * NOTE: raid / slot / class / priority values are stored as plain text in the
 * database, so renaming an existing raid will not rename old rows.
 */

export const GUILD = {
  name: 'Ninth Legion',
  tagline: 'Loot Priorities & Hard Reserves',
  credit: 'Built by Thirtyseven',
}

/** Raids offered in the submit form. Edit to match what exists on WoW Forever. */
export const RAIDS = [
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
  'This only applies to Maximum Effort raids. All other raids remain unchanged.',
  'SR+ has been removed. The system encouraged stacking and blocked progression.',
  'Players may SR two items. Some items are hard-reserved.',
  'Master loot is only used on Kruul and Mephistroth.',
  'Group loot is standard to improve raid speed.',
  'SR item: NEED. MS item: GREED. OS: PASS.',
  'Priority lists determine eligibility.',
  'Decisions are made for raid benefit.',
]

export const LOOT_RULES_GOAL = 'The goal is performance and consistency.'
