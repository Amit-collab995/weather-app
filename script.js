
// API URLs
const API = {
    geocoding: "https://geocoding-api.open-meteo.com/v1/search",
    weather: "https://api.open-meteo.com/v1/forecast"
};

// DOM Elements
const searchForm = document.getElementById("searchForm");
const cityInput = document.getElementById("cityInput");
const searchBtn = document.getElementById("searchBtn");
const message = document.getElementById("message");
const weatherSection = document.getElementById("weatherSection");
const forecastContainer = document.getElementById("forecastContainer");

// State
let debounceTimer;
let lastSearchedCity = "";

// Weather descriptions and icons
const weatherCodes = {
    0: ["Clear Sky", "☀️"],
    1: ["Mainly Clear", "🌤️"],
    2: ["Partly Cloudy", "⛅"],
    3: ["Overcast", "☁️"],
    45: ["Foggy", "🌫️"],
    48: ["Rime Fog", "🌫️"],
    51: ["Light Drizzle", "🌦️"],
    53: ["Moderate Drizzle", "🌦️"],
    55: ["Heavy Drizzle", "🌧️"],
    61: ["Light Rain", "🌧️"],
    63: ["Moderate Rain", "🌧️"],
    65: ["Heavy Rain", "🌧️"],
    71: ["Light Snow", "🌨️"],
    73: ["Moderate Snow", "❄️"],
    75: ["Heavy Snow", "❄️"],
    77: ["Snow Grains", "❄️"],
    80: ["Rain Showers", "🌦️"],
    81: ["Moderate Showers", "🌧️"],
    82: ["Heavy Showers", "⛈️"],
    85: ["Snow Showers", "🌨️"],
    86: ["Heavy Snow Showers", "❄️"],
    95: ["Thunderstorm", "⛈️"],
    96: ["Thunderstorm with Hail", "⛈️"],
    99: ["Heavy Thunderstorm", "⛈️"]
};

// Get weather information
function getWeatherInfo(code) {
    return weatherCodes[code] || ["Unknown Weather", "🌡️"];
}

// Show messages
function showMessage(text, type = "") {
    message.textContent = text;
    message.className = `message ${type}`;
}

// Loading state
function setLoading(isLoading) {
    searchBtn.disabled = isLoading;
    searchBtn.textContent = isLoading ? "Loading..." : "Search";
}

// Validate city input
function validateCity(city) {
    if (!city) {
        throw new Error("Please enter a city name.");
    }

    if (city.length < 2) {
        throw new Error("City name must contain at least 2 characters.");
    }

    if (city.length > 60) {
        throw new Error("City name is too long.");
    }

    if (!/^[\p{L}\p{M}\s.'-]+$/u.test(city)) {
        throw new Error("Please enter a valid city name.");
    }

    return city;
}

// Fetch city coordinates
async function getCityCoordinates(city) {
    const url = `${API.geocoding}?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Unable to search for this city. Please try again.");
    }

    const data = await response.json();

    if (!data.results || data.results.length === 0) {
        throw new Error("City not found. Please check the spelling.");
    }

    return data.results[0];
}

// Fetch weather data
async function getWeatherData(latitude, longitude) {
    const params = new URLSearchParams({
        latitude,
        longitude,
        current: "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m",
        daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
        forecast_days: "5",
        timezone: "auto"
    });

    const response = await fetch(`${API.weather}?${params}`);

    if (!response.ok) {
        throw new Error("Weather service is temporarily unavailable.");
    }

    const data = await response.json();

    if (!data.current || !data.daily) {
        throw new Error("Weather information is unavailable for this city.");
    }

    return data;
}

// Display current weather
function displayCurrentWeather(city, data) {
    const current = data.current;
    const [description, icon] = getWeatherInfo(current.weather_code);

    document.getElementById("cityName").textContent =
        `${city.name}, ${city.country}`;

    document.getElementById("currentDate").textContent =
        new Date().toLocaleDateString("en-IN", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        });

    document.getElementById("weatherIcon").textContent = icon;

    document.getElementById("temperature").textContent =
        `${Math.round(current.temperature_2m)}°C`;

    document.getElementById("description").textContent = description;

    document.getElementById("humidity").textContent =
        `${current.relative_humidity_2m}%`;

    document.getElementById("windSpeed").textContent =
        `${current.wind_speed_10m} km/h`;

    document.getElementById("feelsLike").textContent =
        `${Math.round(current.apparent_temperature)}°C`;
}

// Display five-day forecast
function displayForecast(data) {
    forecastContainer.replaceChildren();

    const daily = data.daily;

    daily.time.forEach((date, index) => {
        const [description, icon] = getWeatherInfo(
            daily.weather_code[index]
        );

        const forecastDate = new Date(`${date}T12:00:00`);

        const dayName = forecastDate.toLocaleDateString("en-IN", {
            weekday: "short"
        });

        const card = document.createElement("div");
        card.className = "forecast-card";

        const day = document.createElement("h3");
        day.textContent = dayName;

        const weatherIcon = document.createElement("div");
        weatherIcon.className = "icon";
        weatherIcon.textContent = icon;

        const condition = document.createElement("p");
        condition.textContent = description;
        condition.style.fontSize = "11px";

        const maxTemp = document.createElement("p");
        maxTemp.className = "max-temp";
        maxTemp.textContent =
            `${Math.round(daily.temperature_2m_max[index])}°C`;

        const minTemp = document.createElement("p");
        minTemp.className = "min-temp";
        minTemp.textContent =
            `${Math.round(daily.temperature_2m_min[index])}°C`;

        const rain = document.createElement("p");
        rain.className = "rain";
        rain.textContent =
            `Rain: ${daily.precipitation_probability_max[index] ?? 0}%`;

        card.append(
            day,
            weatherIcon,
            condition,
            maxTemp,
            minTemp,
            rain
        );

        forecastContainer.appendChild(card);
    });
}

// Main search function
async function searchWeather(cityName) {
    const city = cityName.trim();

    if (city.toLowerCase() === lastSearchedCity) {
        return;
    }

    try {
        validateCity(city);

        setLoading(true);
        showMessage("Fetching weather information...", "");
        weatherSection.hidden = true;

        const location = await getCityCoordinates(city);

        const weatherData = await getWeatherData(
            location.latitude,
            location.longitude
        );

        displayCurrentWeather(location, weatherData);
        displayForecast(weatherData);

        weatherSection.hidden = false;
        lastSearchedCity = city.toLowerCase();

        showMessage(
            `Weather updated successfully for ${location.name}.`,
            "success"
        );

    } catch (error) {
        showMessage(
            error.message || "Something went wrong. Please try again.",
            "error"
        );

        lastSearchedCity = "";
    } finally {
        setLoading(false);
    }
}

// Search on button click or Enter
searchForm.addEventListener("submit", (event) => {
    event.preventDefault();

    clearTimeout(debounceTimer);
    searchWeather(cityInput.value);
});

// Debounce search while typing
cityInput.addEventListener("input", () => {
    clearTimeout(debounceTimer);

    lastSearchedCity = "";

    const city = cityInput.value.trim();

    if (city.length < 2) {
        showMessage("Enter at least 2 characters to search.");
        return;
    }

    debounceTimer = setTimeout(() => {
        searchWeather(city);
    }, 800);
});
