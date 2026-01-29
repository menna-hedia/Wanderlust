// navigations 
let views = document.querySelectorAll('.view');
let navItems = document.querySelectorAll('.nav-item');

function switchView(viewId) {
     
    let targetView = document.getElementById(viewId + '-view');
    if (targetView) {
        for (let i = 0; i < views.length; i++) {
        views[i].classList.remove('active');
    }
        targetView.classList.add('active');
    }

    for (let i = 0; i < navItems.length; i++) {
        if (navItems[i].dataset.view === viewId) {
            navItems[i].classList.add('active');
        } else {
            navItems[i].classList.remove('active');
        }
    }
    window.location.hash = viewId;

    document.getElementById('page-title').innerText =
        viewId.charAt(0).toUpperCase() + viewId.slice(1);
}
for (let i = 0; i < navItems.length; i++) {
    navItems[i].addEventListener('click', function() {
        let viewId = navItems[i].dataset.view;
        switchView(viewId);
    });
}
var initialView = window.location.hash.replace('#','') || 'home'; 
switchView(initialView);


// step 1 : Dashboard View

// get countries & add to list 
async function fetchAvailableCountries() {
    var countrySelect = document.getElementById('global-country');
    var response = await fetch('https://date.nager.at/api/v3/AvailableCountries');
    var countries = await response.json();
    countrySelect.innerHTML = '<option value="">Select Country</option>';
    for (var i = 0; i < countries.length; i++) {
        var option = document.createElement('option');
        option.value = countries[i].countryCode;
        option.textContent = countries[i].name;
        countrySelect.append(option);
    }
}

// get country details 
async function getCountryDetails(countryCode) {
    var response = await fetch('https://restcountries.com/v3.1/alpha/' + countryCode);
    var json = await response.json();
    var data = json[0];

    document.getElementById('selected-country-flag').src = data.flags.png;
    document.querySelector('.dashboard-country-flag').src = data.flags.png;
    document.getElementById('selected-country-name').textContent = data.name.common;
    document.querySelector('.dashboard-country-title h3').textContent = data.name.common;
    document.querySelector('.official-name').textContent = data.name.official;
    document.querySelector('.region').innerHTML = '<i class="fa-solid fa-location-dot"></i> ' + data.continents[0] + ' • ' + data.subregion;

    var detailValues = document.querySelector('.dashboard-country-grid').querySelectorAll('.value');
    detailValues[0].textContent = data.capital ? data.capital[0] : 'N/A';
    detailValues[1].textContent = data.population.toLocaleString();
    detailValues[2].textContent = data.area.toLocaleString() + ' km²';
    detailValues[3].textContent = data.continents[0];
    detailValues[4].textContent = data.idd.root + (data.idd.suffixes ? data.idd.suffixes[0] : '');
    detailValues[5].textContent = data.car.side.charAt(0).toUpperCase() + data.car.side.slice(1);
    detailValues[6].textContent = data.startOfWeek.charAt(0).toUpperCase() + data.startOfWeek.slice(1);
// search 
    var currencyKey = Object.keys(data.currencies)[0];
    document.querySelector('.dashboard-country-extras .extra-tag').textContent =
        data.currencies[currencyKey].name + ' (' + data.currencies[currencyKey].symbol + ')';

    var languages = Object.values(data.languages).join(', ');
    document.querySelectorAll('.extra-tags')[1].textContent = languages;

    startLiveClock(data.timezones[0]);
}

// get holidays and events stats
async function updateStats(countryCode, year, city) {
    var holidayRes = await fetch('https://date.nager.at/api/v3/PublicHolidays/' + year + '/' + countryCode);
    var holidays = await holidayRes.json();
    document.getElementById('stat-holidays').textContent = holidays.length;

    var eventRes = await fetch('https://app.ticketmaster.com/discovery/v2/events.json?apikey=VwECw2OiAzxVzIqnwmKJUG41FbeXJk1y&city=' + city + '&size=1');
    var eventData = await eventRes.json();

    var totalEvents = 0;
    if (eventData.page && eventData.page.totalElements) {
        totalEvents = eventData.page.totalElements;
    }
    if (totalEvents > 500) {
        totalEvents = "500+";
    }
    document.getElementById('stat-events').textContent = totalEvents;
}

// search and load country details & stats
document.getElementById('dashboard-country-info-section').style.display = 'none';

document.getElementById('global-search-btn').addEventListener('click', async function() {
    const countryCode = document.getElementById('global-country').value;
    const city = document.getElementById('global-city').value;
    const year = document.getElementById('global-year').value;

    await getCountryDetails(countryCode);
    await updateStats(countryCode, year, city);
    document.getElementById('selected-destination').style.display = 'block';

    document.getElementById('dashboard-country-info-section').style.display = 'block';
});

fetchAvailableCountries();


//clear button
document.getElementById('clear-selection-btn').addEventListener('click', function() {
    document.getElementById('global-country').value = '';
    document.getElementById('global-city').value = '';

    document.getElementById('dashboard-country-info-section').style.display = 'none';

    document.getElementById('selected-destination').style.display = 'none';

    document.getElementById('selected-country-flag').src = '';
    document.getElementById('selected-country-name').textContent = '';
    document.getElementById('selected-city-name').textContent = '';

 
});

// time (search) 
let clockTimer;
function startLiveClock(offsetString) {
    if (clockTimer) clearInterval(clockTimer);

    var timeDisplay = document.getElementById('country-local-time');
    var offsetValue = 0;
    if (offsetString.includes('+') || offsetString.includes('-')) {
        var parts = offsetString.replace('UTC', '').split(':');
        var hours = parseInt(parts[0]);
        var minutes = parts[1] ? parseInt(parts[1]) : 0;
        offsetValue = hours + (minutes / 60);
    }

    clockTimer = setInterval(function() {
        var now = new Date();
        var utc = now.getTime() + (now.getTimezoneOffset() * 60000);
        var countryTime = new Date(utc + (3600000 * offsetValue));
        timeDisplay.textContent = countryTime.toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: true
        });
    }, 1000);
}

document.getElementById('global-country').addEventListener('change', function(e) {
    let countryCode = e.target.value;
    if (!countryCode) return;

    let countryName = e.target.options[e.target.selectedIndex].text;
    let year = document.getElementById('global-year').value;
    let citySelect = document.getElementById('global-city');

    document.getElementById('loading-overlay').classList.remove('hidden');

    let cleanName = countryName.replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E6}-\u{1F1FF}]/gu, '').trim();
    citySelect.innerHTML = '<option>Loading cities...</option>';

    fetch('https://countriesnow.space/api/v0.1/countries/cities', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ country: cleanName })
    }).then(function(res) {
        return res.json();
    }).then(function(data) {
        citySelect.innerHTML = '';
        if (data.data) {
            for (var i = 0; i < data.data.length; i++) {
                var opt = document.createElement('option');
                opt.value = data.data[i];
                opt.textContent = data.data[i];
                citySelect.appendChild(opt);
            }
        }
    }).then(function() {
        getCountryDetails(countryCode);
        updateStats(countryCode, year, 'Cairo');
        document.getElementById('dashboard-country-info-section').style.display = 'block';
    }).finally(function() {
        document.getElementById('loading-overlay').classList.add('hidden');
    });
});

// step 2 : Discovery Tools

// display holidays
async function holidays(countryCode, year) {
    var container = document.getElementById('holidays-content');

    var res = await fetch('https://date.nager.at/api/v3/PublicHolidays/' + year + '/' + countryCode);
    var holidays = await res.json();

    container.innerHTML = '';

    for (var i = 0; i < holidays.length; i++) {
        var h = holidays[i];
        var date = new Date(h.date);
        var day = date.getDate();
        var month = date.toLocaleString('en-US', { month: 'short' });
        var dayName = date.toLocaleString('en-US', { weekday: 'long' });

        var card = '<div class="holiday-card">' +
            '<div class="holiday-card-header">' +
                '<div class="holiday-date-box"><span class="day">' + day + '</span><span class="month">' + month + '</span></div>' +
                '<button class="holiday-action-btn" onclick="saveToPlans(\'' + h.name + '\', \'' + h.date + '\', \'Holiday\')">' +
                    '<i class="fa-regular fa-heart"></i>' +
                '</button>' +
            '</div>' +
            '<h3>' + h.name + '</h3>' +
            '<p class="holiday-name">' + h.localName + '</p>' +
            '<div class="holiday-card-footer">' +
                '<span class="holiday-day-badge"><i class="fa-regular fa-calendar"></i> ' + dayName + '</span>' +
                '<span class="holiday-type-badge">' + h.types[0] + '</span>' +
            '</div>' +
        '</div>';

        container.innerHTML += card;
    }

    if (holidays.length === 0) {
        container.style.display="none";
    }
}

// display events 
async function events(city, countryCode) {
    var container = document.getElementById('events-content');
    var apiKey = 'VwECw2OiAzxVzIqnwmKJUG41FbeXJk1y';


    var res = await fetch('https://app.ticketmaster.com/discovery/v2/events.json?apikey=' + apiKey + '&city=' + city + '&countryCode=' + countryCode + '&size=10');
    var data = await res.json();

    container.innerHTML = '';

    if (!data._embedded) {
                container.style.display="none";

        return;
    }

    var eventsList = data._embedded.events;

    for (var i = 0; i < eventsList.length; i++) {
        var ev = eventsList[i];
        var card = '<div class="event-card">' +
            '<div class="event-card-image">' +
                '<img src="' + ev.images[0].url + '" alt="' + ev.name + '">' +
                '<span class="event-card-category">' + ev.classifications[0].segment.name + '</span>' +
            '</div>' +
            '<div class="event-card-body">' +
                '<h3>' + ev.name + '</h3>' +
                '<div class="event-card-info">' +
                    '<div><i class="fa-regular fa-calendar"></i> ' + ev.dates.start.localDate + '</div>' +
                    '<div><i class="fa-solid fa-location-dot"></i> ' + ev._embedded.venues[0].name + '</div>' +
                '</div>' +
                '<div class="event-card-footer">' +
                    '<button class="btn-event" onclick="saveToPlans(\'' + ev.name + '\', \'' + ev.dates.start.localDate + '\', \'Event\')">' +
                        '<i class="fa-regular fa-heart"></i> Save' +
                    '</button>' +
                    '<a href="' + ev.url + '" target="_blank" class="btn-buy-ticket">Tickets</a>' +
                '</div>' +
            '</div>' +
        '</div>';

        container.innerHTML += card;
    }
}

// display weather 
async function updateWeather(city) {
    const weatherContainer = document.getElementById('weather-content');

    const coordsRes = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(city)}`);
    const coords = await coordsRes.json();
    if (!coords[0]) return;

    const { lat, lon } = coords[0];

    const response = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,uv_index&hourly=temperature_2m,weather_code,precipitation_probability&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max&timezone=auto`);
    const data = await response.json();

    const current = data.current;
    const daily = data.daily;
    const hourly = data.hourly;
    const weatherInfo = getWeatherInfo(current.weather_code);

    weatherContainer.querySelector('.weather-location span').textContent = city;
    weatherContainer.querySelector('.weather-time').textContent = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
    weatherContainer.querySelector('.temp-value').textContent = Math.round(current.temperature_2m);
    weatherContainer.querySelector('.weather-hero-icon').innerHTML = `<i class="${weatherInfo.icon}"></i>`;
    weatherContainer.querySelector('.weather-condition').textContent = weatherInfo.label;
    weatherContainer.querySelector('.weather-feels').textContent = `Feels like ${Math.round(current.apparent_temperature)}°C`;
    weatherContainer.querySelector('.high').innerHTML = `<i class="fa-solid fa-arrow-up"></i> ${Math.round(daily.temperature_2m_max[0])}°`;
    weatherContainer.querySelector('.low').innerHTML = `<i class="fa-solid fa-arrow-down"></i> ${Math.round(daily.temperature_2m_min[0])}°`;

    const details = weatherContainer.querySelectorAll('.detail-value');
    details[0].textContent = `${current.relative_humidity_2m}%`;
    details[1].textContent = `${current.wind_speed_10m} km/h`;
    details[2].textContent = Math.round(current.uv_index);
    details[3].textContent = `${daily.precipitation_probability_max[0]}%`;

    const hourlyScroll = weatherContainer.querySelector('.hourly-scroll');
    hourlyScroll.innerHTML = '';
    for (let i = 0; i < 12; i++) {
        const time = new Date(hourly.time[i]).toLocaleTimeString('en-US', { hour: 'numeric', hour12: true });
        const hInfo = getWeatherInfo(hourly.weather_code[i]);
        hourlyScroll.innerHTML += `
            <div class="hourly-item ${i === 0 ? 'now' : ''}">
                <span class="hourly-time">${i === 0 ? 'Now' : time}</span>
                <div class="hourly-icon"><i class="${hInfo.icon}"></i></div>
                <span class="hourly-temp">${Math.round(hourly.temperature_2m[i])}°</span>
            </div>`;
    }

    const forecastList = weatherContainer.querySelector('.forecast-list');
    forecastList.innerHTML = '';
    for (let i = 0; i < 7; i++) {
        const date = new Date(daily.time[i]);
        const dayName = i === 0 ? 'Today' : date.toLocaleDateString('en-US', { weekday: 'short' });
        const dayDate = date.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
        const dInfo = getWeatherInfo(daily.weather_code[i]);

        forecastList.innerHTML += `
            <div class="forecast-day ${i === 0 ? 'today' : ''}">
                <div class="forecast-day-name"><span class="day-label">${dayName}</span><span class="day-date">${dayDate}</span></div>
                <div class="forecast-icon"><i class="${dInfo.icon}"></i></div>
                <div class="forecast-temps">
                    <span class="temp-max">${Math.round(daily.temperature_2m_max[i])}°</span>
                    <span class="temp-min">${Math.round(daily.temperature_2m_min[i])}°</span>
                </div>
                <div class="forecast-precip">
                    ${daily.precipitation_probability_max[i] > 0 ? `<i class="fa-solid fa-droplet"></i><span>${daily.precipitation_probability_max[i]}%</span>` : ''}
                </div>
            </div>`;
    }
}

function getWeatherInfo(code) {
    const codes = {
        0: { label: "Clear Sky", icon: "fa-solid fa-sun" },
        1: { label: "Mainly Clear", icon: "fa-solid fa-cloud-sun" },
        2: { label: "Partly Cloudy", icon: "fa-solid fa-cloud-sun" },
        3: { label: "Overcast", icon: "fa-solid fa-cloud" },
        45: { label: "Foggy", icon: "fa-solid fa-smog" },
        51: { label: "Drizzle", icon: "fa-solid fa-cloud-rain" },
        61: { label: "Slight Rain", icon: "fa-solid fa-cloud-showers-heavy" },
        63: { label: "Rainy", icon: "fa-solid fa-cloud-rain" },
        71: { label: "Snowy", icon: "fa-solid fa-snowflake" },
        95: { label: "Thunderstorm", icon: "fa-solid fa-cloud-bolt" }
    };
    return codes[code] || { label: "Cloudy", icon: "fa-solid fa-cloud" };
}

function navigateTo(viewId) {
    var views = document.querySelectorAll('.view');
    for (var i = 0; i < views.length; i++) {
        views[i].classList.remove('active');
    }

    var targetView = document.getElementById(viewId + '-view');
    if (targetView) {
        targetView.classList.add('active');
    }

    var country = document.getElementById('global-country').value;
    var city = document.getElementById('global-city').value;
    var year = document.getElementById('global-year').value;

    if (viewId === 'holidays') {
        holidays(country, year);
    } else if (viewId === 'events') {
        events(city, country);
    } else if (viewId === 'weather') {
        updateWeather(city);
    }
}

for (var i = 0; i < navItems.length; i++) {
    navItems[i].addEventListener('click', function(e) {
        e.preventDefault();
        var targetView = this.getAttribute('data-view');
        navigateTo(targetView);
        for (var j = 0; j < navItems.length; j++) {
            navItems[j].classList.remove('active');
        }

        this.classList.add('active');
    });
}

// step 3 : My Plans Page
function toggleFavorite(type, title, date, location, btn) {
    let favorites = JSON.parse(localStorage.getItem('myFavorites')) || [];
    const id = title + date;
    const index = favorites.findIndex(item => item.id === id);

    if (index === -1) {
        favorites.push({ id, type, title, date, location });
        btn.style.color = "red";
    } else {
        favorites.splice(index, 1);
        btn.style.color = "";
    }

    localStorage.setItem('myFavorites', JSON.stringify(favorites));
}

document.querySelectorAll('.holiday-action-btn, .event-card-save, .lw-card .holiday-action-btn').forEach(btn => {
    btn.addEventListener('click', function() {
        const card = btn.closest('.holiday-card, .event-card, .lw-card');
        const type = card.querySelector('.holiday-type-badge, .event-card-category, .lw-badge').textContent.trim();
        const title = card.querySelector('h3').textContent.trim();
        const dateEl = card.querySelector('.holiday-date-box .day, .lw-dates, .event-card-info div:first-child');
        const date = dateEl ? dateEl.textContent.trim() : "";
        const locationEl = card.querySelector('.holiday-card-footer .fa-location-dot, .event-card-info .fa-location-dot');
        const location = locationEl ? locationEl.parentNode.textContent.trim() : "";

        toggleFavorite(type, title, date, location, btn);
    });
});

function savePlan(type, name, date, location, event) {
    if (event) event.preventDefault();

    let plans = JSON.parse(localStorage.getItem('myPlans')) || [];
    const id = name + date;
    const btn = event.currentTarget;
    const index = plans.findIndex(p => p.id === id);

    if (index === -1) {
        plans.push({ id, type, title: name, date, location });
        btn.style.color = "red";
    } else {
        plans.splice(index, 1);
        btn.style.color = "";
    }

    localStorage.setItem('myPlans', JSON.stringify(plans));
    updatePlansUI();
}

function updatePlansUI() {
    const container = document.getElementById('plans-content');
    const plans = JSON.parse(localStorage.getItem('myPlans')) || [];

    if (plans.length === 0) {
        container.innerHTML = `<div class="empty-state">
              <div class="empty-icon"><i class="fa-solid fa-heart-crack"></i></div>
              <h3>No Saved Plans Yet</h3>
              <p>Start exploring and save holidays, events, or long weekends you like!</p>
              <button class="btn-primary" id="start-exploring-btn">
                <i class="fa-solid fa-compass"></i> Start Exploring
              </button>
            </div>`;
        return;
    }

    container.innerHTML = plans.map(p => `
        <div class="plan-card">
            <span>${p.type}</span>
            <h4>${p.title}</h4>
            <div>${p.date} | ${p.location}</div>
            <button onclick="removePlan('${p.id}')">Remove</button>
        </div>
    `).join('');
}

function removePlan(id) {
    let plans = JSON.parse(localStorage.getItem('myPlans')) || [];
    plans = plans.filter(p => p.id !== id);
    localStorage.setItem('myPlans', JSON.stringify(plans));
    updatePlansUI();
}

document.addEventListener('DOMContentLoaded', () => {
    updatePlansUI();
});

// step 4 : Currency Converter 
const API_KEY = "805842951e5953ad31497176";
async function performConversion() {
    let from = document.getElementById('currency-from').value;
    let to = document.getElementById('currency-to').value;
    let amount = document.getElementById('currency-amount').value || 100;

    let resultContainer = document.getElementById('currency-result');
    let fromDisplay = resultContainer.querySelector('.conversion-from .amount');
    let fromCodeDisplay = resultContainer.querySelector('.conversion-from .currency-code');
    let toDisplay = resultContainer.querySelector('.conversion-to .amount');
    let toCodeDisplay = resultContainer.querySelector('.conversion-to .currency-code');
    let rateText = resultContainer.querySelector('.exchange-rate-info p');
    let lastUpdate = resultContainer.querySelector('.exchange-rate-info small');

    let response = await fetch(`https://v6.exchangerate-api.com/v6/${API_KEY}/pair/${from}/${to}/${amount}`);
    let data = await response.json();

    if (data.result === "success") {
        fromDisplay.textContent = parseFloat(amount).toLocaleString(undefined, { minimumFractionDigits: 2 });
        fromCodeDisplay.textContent = from;
        toDisplay.textContent = data.conversion_result.toLocaleString(undefined, { minimumFractionDigits: 2 });
        toCodeDisplay.textContent = to;
        rateText.textContent = `1 ${from} = ${data.conversion_rate.toFixed(4)} ${to}`;
        lastUpdate.textContent = `Last updated: ${new Date().toLocaleString()}`;
    }
}

document.getElementById('convert-btn').onclick = performConversion;

let cards = document.querySelectorAll('.popular-currency-card');
for (let i = 0; i < cards.length; i++) {
    cards[i].onclick = function() {
        document.getElementById('currency-to').value = this.querySelector('.code').textContent;
        performConversion();
    }
}
