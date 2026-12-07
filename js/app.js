// Ludo Arena Stage 1: frontend-only authentication demo.
// IMPORTANT: localStorage is NOT secure authentication. Replace with a real backend before public launch.
const USERS_KEY = "ludoArenaDemoUsers";
const SESSION_KEY = "ludoArenaDemoSession";

function getUsers(){ try{return JSON.parse(localStorage.getItem(USERS_KEY)) || [];}catch{return [];} }
function setMessage(id,message,success=false){const el=document.getElementById(id);if(!el)return;el.textContent=message;el.className=success?"form-message success":"form-message";}
document.querySelectorAll(".toggle").forEach(button=>{
  button.addEventListener("click",()=>{const input=document.getElementById(button.dataset.target);if(!input)return;const show=input.type==="password";input.type=show?"text":"password";button.textContent=show?"Hide":"Show";});
});
const signupForm=document.getElementById("signupForm");
if(signupForm) signupForm.addEventListener("submit",event=>{
  event.preventDefault();
  const username=document.getElementById("username").value.trim();
  const email=document.getElementById("email").value.trim().toLowerCase();
  const password=document.getElementById("password").value;
  const confirm=document.getElementById("confirmPassword").value;
  if(username.length<3)return setMessage("signupMessage","Username must contain at least 3 characters.");
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return setMessage("signupMessage","Please enter a valid email address.");
  if(password.length<8)return setMessage("signupMessage","Password must contain at least 8 characters.");
  if(password!==confirm)return setMessage("signupMessage","Passwords do not match.");
  const users=getUsers();
  if(users.some(user=>user.email===email))return setMessage("signupMessage","This email is already registered. Please log in.");
  // Demo only: never store plain-text passwords in a real application.
  users.push({username,email,password});
  localStorage.setItem(USERS_KEY,JSON.stringify(users));
  localStorage.setItem(SESSION_KEY,JSON.stringify({username,email}));
  setMessage("signupMessage","Account created! Opening your player lobby…",true);
  setTimeout(()=>location.href="dashboard.html",700);
});
const loginForm=document.getElementById("loginForm");
if(loginForm) loginForm.addEventListener("submit",event=>{
  event.preventDefault();
  const email=document.getElementById("loginEmail").value.trim().toLowerCase();
  const password=document.getElementById("loginPassword").value;
  const user=getUsers().find(item=>item.email===email && item.password===password);
  if(!user)return setMessage("loginMessage","Incorrect email or password. If this is your first visit, create an account.");
  localStorage.setItem(SESSION_KEY,JSON.stringify({username:user.username,email:user.email}));
  setMessage("loginMessage","Login successful! Entering the arena…",true);
  setTimeout(()=>location.href="dashboard.html",600);
});
const forgot=document.getElementById("forgotLink");
if(forgot)forgot.addEventListener("click",event=>{event.preventDefault();setMessage("loginMessage","Password recovery will be connected to email authentication in the backend stage.");});
const session=(()=>{try{return JSON.parse(localStorage.getItem(SESSION_KEY));}catch{return null;}})();
if(location.pathname.endsWith("dashboard.html")){
  if(!session)location.href="login.html";
  else document.getElementById("welcomeName").textContent=session.username;
}
const logout=document.getElementById("logoutBtn");
if(logout)logout.addEventListener("click",()=>{localStorage.removeItem(SESSION_KEY);location.href="login.html";});
