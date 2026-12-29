MOODS = {
    "relaxing": {
        "any": {"Simulator", "Puzzle"},
        "none": {"Horror", "Warfare", "Survival", "Shooter", "Fighting"},
    },
    "scary": {
        "any": {"Horror"},
        "none": {"Comedy", "Kids"},
    },
    "with_friends": {
        "any": {"Co-operative", "Split screen", "Party"},
        "none": set(),
    },
    "story": {
        "any": {"Drama", "Mystery", "Visual Novel", "Point-and-click"},
        "none": {"Sport", "Racing", "MOBA", "Battle Royale"},
    },
    "competitive": {
        "any": {"Battle Royale", "MOBA", "Fighting", "Sport"},
        "none": {"Kids"},
    },
    "quick": {
        "any": {"Arcade", "Pinball", "Card & Board Game", "Music", "Quiz/Trivia"},
        "none": {"Role-playing (RPG)", "Open world", "Massively Multiplayer Online (MMO)"},
    },
}


def matches_mood(tags: set[str], mood: str) -> bool:
    rules = MOODS[mood]
    return bool(tags & rules["any"]) and not (tags & rules["none"])