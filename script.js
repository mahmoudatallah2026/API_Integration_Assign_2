let theInput = document.getElementById("github-input");
let getButton = document.getElementById("get-btn");
let reposData = document.getElementById("show-data");
let userProfile = document.getElementById("user-profile");
let themeToggle = document.getElementById("theme-toggle");
let searchHistoryContainer = document.getElementById("search-history");
let filterLang = document.getElementById("filter-lang");
let sortRepos = document.getElementById("sort-repos");
let repoControls = document.getElementById("repo-controls");

let currentRepos = [];
let searchHistory = JSON.parse(localStorage.getItem("github_search_history")) || [];

// Theme Logic
const savedTheme = localStorage.getItem("github_theme") || "dark";
if (savedTheme === "light") {
    document.body.classList.add("light-mode");
    themeToggle.innerHTML = '<i class="fa-solid fa-moon"></i>';
}
themeToggle.addEventListener("click", () => {
    document.body.classList.toggle("light-mode");
    const isLight = document.body.classList.contains("light-mode");
    themeToggle.innerHTML = isLight ? '<i class="fa-solid fa-moon"></i>' : '<i class="fa-solid fa-sun"></i>';
    localStorage.setItem("github_theme", isLight ? "light" : "dark");
});

// Render History
function renderHistory() {
    searchHistoryContainer.innerHTML = '';
    if (searchHistory.length > 0) {
        let historyTitle = document.createElement("span");
        historyTitle.className = "history-title";
        historyTitle.textContent = "Recent: ";
        searchHistoryContainer.appendChild(historyTitle);

        searchHistory.forEach(user => {
            let chip = document.createElement("span");
            chip.className = "history-chip";
            chip.textContent = user;
            chip.onclick = () => {
                theInput.value = user;
                getRepos();
            };
            searchHistoryContainer.appendChild(chip);
        });
    }
}
renderHistory();

// Main Search logic
getButton.addEventListener("click", getRepos);
theInput.addEventListener("keypress", function(e) {
    if (e.key === "Enter") getRepos();
});

async function getRepos() {
    const username = theInput.value.trim();
    if (username === "") {
        showError("Please enter a GitHub username!");
        return;
    }

    if (!searchHistory.includes(username)) {
        searchHistory.unshift(username);
        if (searchHistory.length > 5) searchHistory.pop();
        localStorage.setItem("github_search_history", JSON.stringify(searchHistory));
        renderHistory();
    } else {
        searchHistory = searchHistory.filter(u => u !== username);
        searchHistory.unshift(username);
        localStorage.setItem("github_search_history", JSON.stringify(searchHistory));
        renderHistory();
    }

    reposData.innerHTML = `
        <div class="loader-container">
            <div class="loader"></div>
            <p>Fetching repositories...</p>
        </div>`;
    userProfile.innerHTML = '';
    repoControls.style.display = "none";
    currentRepos = [];

    try {
        const userRes = await fetch(`https://api.github.com/users/${username}`);
        if (!userRes.ok) throw new Error("User Not Found");
        const userData = await userRes.json();

        const reposRes = await fetch(`https://api.github.com/users/${username}/repos?sort=updated&per_page=100`);
        currentRepos = await reposRes.json();

        userProfile.innerHTML = `
            <div class="profile-card">
                <img src="${userData.avatar_url}" alt="${userData.login}'s avatar">
                <div class="profile-info">
                    <h2>${userData.name || userData.login}</h2>
                    <p class="bio">${userData.bio || 'This user has no bio.'}</p>
                    <div class="stats">
                        <span><i class="fa-solid fa-users"></i> ${userData.followers} Followers</span>
                        <span><i class="fa-solid fa-code-branch"></i> ${userData.public_repos} Repos</span>
                    </div>
                </div>
                <a href="${userData.html_url}" target="_blank" class="view-profile-btn">View Profile</a>
            </div>
        `;

        reposData.innerHTML = ''; 

        if (currentRepos.length === 0) {
            reposData.innerHTML = `
                <div class="empty-state">
                    <i class="fa-regular fa-folder-open"></i>
                    <p>This user has no public repositories.</p>
                </div>`;
            return;
        }

        repoControls.style.display = "flex";
        populateLanguageFilter(currentRepos);
        renderRepos();

    } catch (err) {
        showError("User Not Found or Error Occurred!");
    }
}

function showError(msg) {
    reposData.innerHTML = `
        <div class="empty-state error">
            <i class="fa-solid fa-circle-exclamation"></i>
            <p>${msg}</p>
        </div>`;
    userProfile.innerHTML = '';
    repoControls.style.display = "none";
}

function populateLanguageFilter(repos) {
    const langs = new Set();
    repos.forEach(r => { if (r.language) langs.add(r.language); });
    
    filterLang.innerHTML = '<option value="all">All Languages</option>';
    Array.from(langs).sort().forEach(lang => {
        let opt = document.createElement("option");
        opt.value = lang;
        opt.textContent = lang;
        filterLang.appendChild(opt);
    });
}

function renderRepos() {
    reposData.innerHTML = '';
    let filtered = currentRepos;
    
    if (filterLang.value !== "all") {
        filtered = filtered.filter(r => r.language === filterLang.value);
    }

    const sortBy = sortRepos.value;
    if (sortBy === "stars") {
        filtered = filtered.sort((a, b) => b.stargazers_count - a.stargazers_count);
    } else if (sortBy === "name") {
        filtered = filtered.sort((a, b) => a.name.localeCompare(b.name));
    } else {
        filtered = filtered.sort((a, b) => new Date(b.pushed_at) - new Date(a.pushed_at));
    }

    if (filtered.length === 0) {
         reposData.innerHTML = `
            <div class="empty-state">
                <i class="fa-regular fa-face-frown-open"></i>
                <p>No repositories match this filter.</p>
            </div>`;
         return;
    }

    let delay = 0;
    filtered.forEach((repo) => {
        let mainDiv = document.createElement("div");
        mainDiv.className = 'repo-box';
        mainDiv.style.animationDelay = `${delay}s`;
        delay += 0.03;

        let headerDiv = document.createElement("div");
        headerDiv.className = 'repo-header';
        
        let nameAndIcon = document.createElement("div");
        nameAndIcon.className = "repo-title-wrap";
        nameAndIcon.innerHTML = `<i class="fa-regular fa-bookmark"></i> <h3>${repo.name}</h3>`;
        
        headerDiv.appendChild(nameAndIcon);

        let descPara = document.createElement("p");
        descPara.className = "repo-desc";
        descPara.textContent = repo.description || "No description provided.";

        let footerDiv = document.createElement("div");
        footerDiv.className = "repo-footer";

        let statsDiv = document.createElement("div");
        statsDiv.className = "repo-stats";
        
        let language = repo.language ? `<span class="lang"><i class="fa-solid fa-circle lang-icon"></i> ${repo.language}</span>` : '';
        let stars = `<span class="stars"><i class="fa-solid fa-star"></i> ${repo.stargazers_count}</span>`;
        let forks = `<span class="forks"><i class="fa-solid fa-code-fork"></i> ${repo.forks_count}</span>`;
        
        statsDiv.innerHTML = `${language} ${stars} ${forks}`;

        let visitLink = document.createElement("a");
        visitLink.className = "visit-btn";
        visitLink.href = repo.html_url;
        visitLink.target = "_blank";
        visitLink.innerHTML = 'Visit <i class="fa-solid fa-arrow-up-right-from-square"></i>';

        footerDiv.appendChild(statsDiv);
        footerDiv.appendChild(visitLink);

        mainDiv.appendChild(headerDiv);
        mainDiv.appendChild(descPara);
        mainDiv.appendChild(footerDiv);

        reposData.appendChild(mainDiv);
    });
}
filterLang.addEventListener("change", renderRepos);
sortRepos.addEventListener("change", renderRepos);