
/* MovieTime shared JavaScript */

const API_KEY = "49684c87";
const API_URL = "https://www.omdbapi.com/";

const FAVORITES_KEY = "movietime_favorites";
const USER_KEY = "movietime_username";

const trendingTitles = [
    "Inception",
    "Interstellar",
    "The Dark Knight",
    "Avatar",
    "Titanic",
    "The Matrix",
    "The Avengers",
    "The Lion King"
];

const genreTitles = {
    "Action": ["The Dark Knight", "The Avengers", "Gladiator", "The Matrix"],
    "Comedy": ["Home Alone", "The Mask", "Groundhog Day", "Paddington"],
    "Drama": ["Forrest Gump", "The Shawshank Redemption", "The Green Mile"],
    "Horror": ["The Conjuring", "A Quiet Place", "Get Out"],
    "Romance": ["Titanic", "The Notebook", "Pride & Prejudice"],
    "Animation": ["The Lion King", "Toy Story", "Finding Nemo", "Up"],
    "Sci-Fi": ["Interstellar", "Inception", "The Matrix", "Arrival"],
    "Adventure": ["Avatar", "Jurassic Park", "The Lord of the Rings"]
};

const genreNames = {
    "Action": "Экшн",
    "Comedy": "Комедия",
    "Drama": "Драма",
    "Horror": "Қорқынышты фильм",
    "Romance": "Романтика",
    "Animation": "Анимация",
    "Sci-Fi": "Ғылыми фантастика",
    "Adventure": "Шытырман оқиға",
    "Crime": "Криминал",
    "Fantasy": "Фэнтези",
    "Thriller": "Триллер",
    "Family": "Отбасылық",
    "Mystery": "Детектив",
    "Biography": "Өмірбаян"
};

function getFavorites() {
    try {
        return JSON.parse(localStorage.getItem(FAVORITES_KEY)) || [];
    } catch {
        return [];
    }
}

function saveFavorites(favorites) {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
}

function isFavorite(id) {
    return getFavorites().some(movie => movie.imdbID === id);
}

function toggleFavorite(id) {
    const favorites = getFavorites();
    const existingIndex = favorites.findIndex(movie => movie.imdbID === id);

    if (existingIndex >= 0) {
        favorites.splice(existingIndex, 1);
    } else {
        const movie = window.movieCache?.[id];

        if (!movie) {
            alert("Фильм туралы мәлімет табылмады.");
            return;
        }

        favorites.push(movie);
    }

    saveFavorites(favorites);
    updateFavoriteCount();

    // Карточканың жүрек белгісін жаңарту
    const page = document.body.dataset.page;

    if (page === "favorites") {
        renderMovies(favorites);
    } else {
        document.querySelectorAll(`[data-favorite="${id}"]`)
            .forEach(button => {
                button.textContent = isFavorite(id) ? "❤️ Сақталды" : "♡ Таңдау";
            });
    }
}

async function getMovieByTitle(title) {
    if (!API_KEY || API_KEY === "YOUR_OMDB_API_KEY") {
        throw new Error("API кілтін app.js файлына енгіз.");
    }

    const url = `${API_URL}?apikey=${encodeURIComponent(API_KEY)}&t=${encodeURIComponent(title)}&type=movie`;

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Серверге қосылу мүмкін болмады.");
    }

    const data = await response.json();

    if (data.Response === "False") {
        return null;
    }

    return data;
}

async function getMoviesByTitles(titles) {
    const results = await Promise.all(
        titles.map(async title => {
            try {
                return await getMovieByTitle(title);
            } catch (error) {
                console.error(`"${title}" жүктелмеді:`, error);
                return null;
            }
        })
    );

    return results.filter(Boolean);
}

function translateGenres(genres) {
    if (!genres || genres === "N/A") return "Жанры көрсетілмеген";

    return genres.split(", ").map(genre => {
        return genreNames[genre] || genre;
    }).join(", ");
}

function safeText(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function renderMovies(movies) {
    const grid = document.getElementById("movieGrid");
    const status = document.getElementById("status");

    if (!grid) return;

    window.movieCache = window.movieCache || {};

    if (!movies.length) {
        grid.innerHTML = "";
        if (status) {
            status.textContent =
                "Фильм табылмады. API кілтін және интернет байланысын тексер.";
        }
        return;
    }

    movies.forEach(movie => {
        window.movieCache[movie.imdbID] = movie;
    });

    grid.innerHTML = movies.map(movie => {
        const poster =
            movie.Poster && movie.Poster !== "N/A"
                ? `<img src="${safeText(movie.Poster)}" alt="${safeText(movie.Title)} постері" loading="lazy">`
                : `<span>🎬 Постер жоқ</span>`;

        const favoriteLabel = isFavorite(movie.imdbID)
            ? "❤️ Сақталды"
            : "♡ Таңдау";

        return `
            <article class="mt-card">
                <div class="mt-poster">${poster}</div>
                <div class="mt-card-body">
                    <h3>${safeText(movie.Title)}</h3>
                    <p>${safeText(movie.Year || "Жылы белгісіз")}</p>
                    <p>${safeText(translateGenres(movie.Genre))}</p>
                    <div class="mt-card-actions">
                        <button class="mt-button"
                            data-favorite="${safeText(movie.imdbID)}">
                            ${favoriteLabel}
                        </button>
                        <button class="mt-button secondary"
                            data-trailer="${safeText(movie.Title)}">
                            Трейлер
                        </button>
                    </div>
                </div>
            </article>
        `;
    }).join("");

    if (status) status.textContent = `Табылған фильмдер: ${movies.length}`;
}

function setStatus(message, isError = false) {
    const status = document.getElementById("status");

    if (status) {
        status.textContent = message;
        status.classList.toggle("error", isError);
    }
}

async function loadTrending() {
    setStatus("Танымал фильмдер жүктелуде...");

    try {
        const movies = await getMoviesByTitles(trendingTitles);
        renderMovies(movies);

        if (movies.length) {
            setStatus("Танымал фильмдер топтамасы дайын.");
        }
    } catch (error) {
        setStatus(error.message, true);
    }
}

function loadFavorites() {
    const favorites = getFavorites();

    window.movieCache = window.movieCache || {};

    favorites.forEach(movie => {
        window.movieCache[movie.imdbID] = movie;
    });

    renderMovies(favorites);
}

async function loadGenre(genre) {
    setStatus("Жанрға сай фильмдер ізделуде...");

    try {
        const titles = genreTitles[genre] || [];
        const movies = await getMoviesByTitles(titles);

        // API дерегіндегі жанрға сай келетін фильмдерді ғана қалдыру
        const filtered = movies.filter(movie => {
            if (!movie.Genre || movie.Genre === "N/A") return false;

            return movie.Genre.split(", ").some(item => item === genre);
        });

        renderMovies(filtered);

        if (!filtered.length) {
            setStatus(
                "Бұл жанрдан сәйкес фильм табылмады. Басқа жанрды таңдап көр.",
                false
            );
        }
    } catch (error) {
        setStatus(error.message, true);
    }
}

async function recommendMovie() {
    const select = document.getElementById("recommendGenre");
    if (!select) return;

    const genre = select.value;
    const titles = genreTitles[genre] || [];

    setStatus("Саған лайық фильм іздеп жатырмыз...");

    try {
        const movies = await getMoviesByTitles(titles);

        const filtered = movies.filter(movie =>
            movie.Genre &&
            movie.Genre.split(", ").includes(genre)
        );

        if (!filtered.length) {
            renderMovies([]);
            setStatus(
                "Бұл жанрдан ұсыныс табылмады. Басқа жанрды байқап көр."
            );
            return;
        }

        const randomMovie =
            filtered[Math.floor(Math.random() * filtered.length)];

        renderMovies([randomMovie]);
        setStatus(`Бүгінгі ұсыныс: ${randomMovie.Title}`);
    } catch (error) {
        setStatus(error.message, true);
    }
}

function updateFavoriteCount() {
    const count = document.getElementById("favoriteCount");

    if (count) {
        count.textContent = getFavorites().length;
    }
}

function setupProfile() {
    const form = document.getElementById("profileForm");
    const input = document.getElementById("username");
    const name = document.getElementById("profileName");
    const status = document.getElementById("profileStatus");

    if (!form || !input || !name) return;

    const savedName = localStorage.getItem(USER_KEY) || "";

    input.value = savedName;
    name.textContent = savedName || "Кино сүйер қауым";
    updateFavoriteCount();

    form.addEventListener("submit", event => {
        event.preventDefault();

        const username = input.value.trim();

        if (!username) {
            status.textContent = "Алдымен атыңды енгіз.";
            return;
        }

        localStorage.setItem(USER_KEY, username);
        name.textContent = username;
        status.textContent = "Профиль сәтті сақталды!";
    });
}

function setupCardActions() {
    document.addEventListener("click", event => {
        const favoriteButton = event.target.closest("[data-favorite]");

        if (favoriteButton) {
            toggleFavorite(favoriteButton.dataset.favorite);
            return;
        }

        const trailerButton = event.target.closest("[data-trailer]");

        if (trailerButton) {
            const title = trailerButton.dataset.trailer;
            const url = "https://www.youtube.com/results?search_query=" +
                encodeURIComponent(title + " official trailer");

            window.open(url, "_blank", "noopener,noreferrer");
        }
    });
}

document.addEventListener("DOMContentLoaded", () => {
    setupCardActions();

    const page = document.body.dataset.page ||
        location.pathname.split("/").pop().replace(".html", "");

    if (page === "trending") {
        loadTrending();
    }

    if (page === "favorites") {
        loadFavorites();
    }

    if (page === "genres") {
        const button = document.getElementById("filterGenre");
        const select = document.getElementById("genreSelect");

        if (button && select) {
            button.addEventListener("click", () => loadGenre(select.value));
            loadGenre(select.value);
        }
    }

    if (page === "recommend") {
        const button = document.getElementById("recommendButton");

        if (button) {
            button.addEventListener("click", recommendMovie);
        }

        recommendMovie();
    }

    if (page === "profile") {
        setupProfile();
    }
});
