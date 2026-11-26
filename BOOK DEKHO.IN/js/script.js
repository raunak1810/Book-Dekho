let hamburgerbtn = document.querySelector(".hamburger");
let nav_list = document.querySelector(".nav-list");
let closebtn = document.querySelector(".close");
if (hamburgerbtn && nav_list) hamburgerbtn.addEventListener("click", () => nav_list.classList.add("active"));
if (closebtn && nav_list) closebtn.addEventListener("click", () => nav_list.classList.remove("active"));

let hour = document.getElementById("hour");
let minute = document.getElementById("minute");
let second = document.getElementById("second");
let countToDate = Number(localStorage.getItem("bd_deadline"));
if (!countToDate || countToDate < Date.now()) { countToDate = Date.now() + 24 * 3600 * 1000; localStorage.setItem("bd_deadline", countToDate); } // survives refresh
let previousTimeBetweenDates;
setInterval(() => {
  const currentDate = new Date();
  const timeBetweenDates = Math.ceil((countToDate - currentDate) / 1000);
  flipAllCards(timeBetweenDates);

  previousTimeBetweenDates = timeBetweenDates;
}, 250);

function flipAllCards(time) {
  const seconds = time % 60;
  const minutes = Math.floor(time / 60) % 60;
  const hours = Math.floor(time / 3600);
  if (!hour || !minute || !second) return;
  hour.innerHTML = hours;
  minute.innerHTML = minutes;
  second.innerHTML = seconds;
}


// Counter section logic
if (window.jQuery && $.fn.counterUp) $(document).ready(function () {
  $(".count").counterUp({
    delay: 10,
    time: 1200,
  });
});


