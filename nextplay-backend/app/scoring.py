MAX_SCORE = 100          
MAX_SCORE_NO_LIKES = 85 


def score_game(game_genres, game_platforms, game_rating, pref_genres, pref_platforms, liked_genres=None) -> float:
    score = 0
    pref_liked_genres = set(liked_genres or [])
    pref_genre_set = set(pref_genres or [])
    pref_plat_set = set(pref_platforms or [])

    genre_set = set(game_genres or [])
    overlap = genre_set & pref_genre_set
    if len(genre_set) > 0:
        genre_score = len(overlap) / len(genre_set)
    else:
        genre_score = 0
    score += genre_score * 40

    platform_set = set(game_platforms or [])
    if platform_set & pref_plat_set:
        score += 20

    if game_rating is not None:
        game_fraction = float(game_rating) / 10
        score += game_fraction * 25

    liked_overlap = genre_set & pref_liked_genres
    if len(genre_set) > 0:
        liked_score = len(liked_overlap) / len(genre_set)
        score += liked_score * 15

    max_possible = MAX_SCORE if pref_liked_genres else MAX_SCORE_NO_LIKES
    return (score / max_possible) * 100