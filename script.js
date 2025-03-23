// Quiz data
const API_BASE_URL = "https://opentdb.com/";

// Get token (for unique questions)
async function getToken() {
    try {
        // Check if a token exists in storage
        const storedToken = localStorage.getItem("opentdb_token");
        if (storedToken) {
            console.log("Get token from localStorage:", storedToken);
            return storedToken;
        }

        const response = await fetch(API_BASE_URL + "api_token.php?command=request");
        const data = await response.json();

        if (data.response_code === 0) {
            console.log("Token acquired:", data.token);
            localStorage.setItem("opentdb_token", data.token);
            return data.token; // Return the token
        } else {
            console.error("Error getting token:", data);
            return null;
        }
    } catch (error) {
        console.error("Error fetching token:", error);
        return null;
    }
}

let OPENTDB_TOKEN = "";
/*
Code 0: Success Returned results successfully.
Code 1: No Results Could not return results. The API doesn't have enough
 questions for your query. (Ex. Asking for 50 Questions in a Category
 that only has 20.)
Code 2: Invalid Parameter Contains an invalid parameter. Arguements passed
 in aren't valid. (Ex. Amount = Five)
Code 3: Token Not Found Session Token does not exist.
Code 4: Token Empty Session Token has returned all possible questions for
 the specified query. Resetting the Token is necessary.
Code 5: Rate Limit Too many requests have occurred. Each IP can only access
 the API once every 5 seconds.
*/

// Get questions
async function getQuestions(category, count = 5) {
    try {
        const response = await fetch(`${API_BASE_URL}api.php?amount=${count}&category=${category}&token=${OPENTDB_TOKEN}`);
        const data = await response.json();

        switch (data.response_code) {
            case 0:
                return data.results;
                // break;
            case 1:
                console.log(`Code 1: No Results Could not return results. The API doesn't have enough
 questions for your query. (Ex. Asking for 50 Questions in a Category
 that only has 20.)`);
                break;

            case 2:
                console.log(`Code 2: Invalid Parameter Contains an invalid parameter. Arguements passed
 in aren't valid. (Ex. Amount = Five)`);
                break;

            case 3:
                console.log(`Code 3: Token Not Found Session Token does not exist.`);
                break;

            case 4:
                console.log(`Code 4: Token Expired Session Token has expired.`);
                localStorage.removeItem("opentdb_token");
                return await getQuestions(category, count);
                // break;

            case 5:
                console.log(`Code 5: Rate Limit Exceeded The API has reached
                     its rate limit for this request. Please try again later.`);
                break;
        }
        return null;
    } catch (error) {
        console.error("Question Error:", error);
        return null;
    }
}

// Get quiz categories
async function getCategories() {
    try {
        const response = await fetch(`${API_BASE_URL}api_category.php`);
        const data = await response.json();
        return data.trivia_categories;
    } catch (error) {
        console.error("Error getting categories:", error);
        return null;
    }
}


let currentQuestion = 0;
let score = 0;
let selectedCategory = "";
let questionCount = 0;
let questionsArray = [];

// DOM Elements
const settingsForm = document.getElementById("settings-form");
const questionText = document.getElementById("question-text");
const answersContainer = document.getElementById("answers");
const nextBtn = document.getElementById("next-btn");

document.addEventListener("DOMContentLoaded", async () => {
    // document.getElementById("category").appendChild(
    //     new Option("All")
    // );
    const categories = await getCategories();
    for (let i = 0; i < categories.length; i++) {
        document.getElementById("category").appendChild(
            new Option(`${categories[i].name}`, `${categories[i].id}`)
        )
    }
});

// Handle form submission
settingsForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    OPENTDB_TOKEN = await getToken();

    selectedCategory = document.getElementById("category").value;

    questionCount = parseInt(document.getElementById("question-count").value);

    // Get questions for the selected category
    questionsArray = await getQuestions(selectedCategory, questionCount);

    // Reset game state
    currentQuestion = 0;
    score = 0;
    nextBtn.disabled = true;

    // Show quiz page
    showPage("quiz");
    await loadQuestion();
});

// Show a specific page
function showPage(pageId) {
    document.querySelectorAll(".page").forEach((page) => {
        page.classList.remove("active-page");
    });
    document.getElementById(pageId).classList.add("active-page");
}

function shuffle(array) {
    for (let i = array.length - 1; i > 0; i--) {
      let j = Math.floor(Math.random() * (i + 1));
      [array[i], array[j]] = [array[j], array[i]];
    }
  }

// Load the current question
function loadQuestion() {
    resetAnswers();
    const question = questionsArray[currentQuestion];
    // Clear previous question and options
    answersContainer.innerHTML = "";
    nextBtn.disabled = false;
    questionText.innerHTML = question.question;

    answers = question.incorrect_answers.concat(question.correct_answer);
    shuffle(answers);

    // Create answer buttons
    answers.forEach((option) => {
        const btn = document.createElement("button");
        btn.textContent = option;
        btn.className = "answer-btn";
        btn.addEventListener("click", () => checkAnswer(option, question.correct_answer));
        answersContainer.appendChild(btn);
    });
}

// Check user's answer
function checkAnswer(selectedOption, correctAnswer) {
    const isCorrect = selectedOption === correctAnswer;

    if (isCorrect) {
        score++;
    }

    // Disable other answers
    document.querySelectorAll(".answer-btn").forEach((btn) => {
        btn.disabled = true;
        if (btn.textContent === correctAnswer) {
            btn.style.backgroundColor = "#4CAF50";
        } else if (btn.textContent === selectedOption) {
            btn.style.backgroundColor = "#f44336";
        }
    });

    nextBtn.disabled = false;
}

// Next question button
nextBtn.addEventListener("click", () => {
    currentQuestion++;

    if (currentQuestion < questionCount) {
        answersContainer.innerHTML = "";
        loadQuestion();
    } else {
        showPage("results");
        document.getElementById("score").textContent = `${score}/${questionCount}`;
    }
});

// Reset game
function resetGame() {
    showPage("settings");
    document.getElementById("question-count").value = "10";
    document.getElementById("category").selectedIndex = 0;
}

// Reset answer buttons
function resetAnswers() {
    answersContainer.innerHTML = "";
    nextBtn.disabled = true;
    document.querySelectorAll(".answer-btn").forEach((btn) => (btn.style.backgroundColor = ""));
}
