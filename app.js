/* DELTA DEUTSCH ACADEMY Student Portal
   Publishable key is intended for browser use. Never place service_role/secret keys here. */
const SUPABASE_URL = "https://pgcjnxvitgwyrvdrzgrz.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_0y3WqXTL57bZU5hruW46ow_vWStzclQ";
const { createClient } = supabase;
const db = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
});

const $ = (id) => document.getElementById(id);
let currentUser = null;
let selectedCourse = null;
$("year").textContent = new Date().getFullYear();

function message(target, text, success = false) {
  target.textContent = text;
  target.className = success ? "message success" : "message";
}
function showLogin() {
  $("loginView").classList.remove("hidden");
  $("dashboardView").classList.add("hidden");
}
function showDashboard() {
  $("loginView").classList.add("hidden");
  $("dashboardView").classList.remove("hidden");
}
function friendlyError(error) {
  const msg = (error && error.message) || "একটি সমস্যা হয়েছে। আবার চেষ্টা করো।";
  if (/invalid login credentials/i.test(msg)) return "Email অথবা Password সঠিক নয়। Academy থেকে পাওয়া তথ্য দিয়ে আবার চেষ্টা করো।";
  if (/email not confirmed/i.test(msg)) return "তোমার Email এখনো নিশ্চিত করা হয়নি। Academy কর্তৃপক্ষের সঙ্গে যোগাযোগ করো।";
  return msg;
}

$("togglePassword").addEventListener("click", () => {
  const input = $("password");
  input.type = input.type === "password" ? "text" : "password";
  $("togglePassword").textContent = input.type === "password" ? "দেখুন" : "লুকান";
});

$("loginForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = $("loginButton");
  button.disabled = true;
  button.textContent = "লগইন হচ্ছে...";
  message($("loginMessage"), "");
  const { data, error } = await db.auth.signInWithPassword({
    email: $("email").value.trim(),
    password: $("password").value
  });
  button.disabled = false;
  button.innerHTML = 'লগইন করুন <span>→</span>';
  if (error) return message($("loginMessage"), friendlyError(error));
  currentUser = data.user;
  await loadDashboard();
});

$("logoutButton").addEventListener("click", async () => {
  await db.auth.signOut();
  currentUser = null;
  showLogin();
});

$("forgotButton").addEventListener("click", () => {
  $("resetEmail").value = $("email").value.trim();
  $("resetMessage").textContent = "";
  $("modal").classList.remove("hidden");
  $("resetEmail").focus();
});
$("closeModal").addEventListener("click", () => $("modal").classList.add("hidden"));
$("modal").addEventListener("click", (event) => {
  if (event.target === $("modal")) $("modal").classList.add("hidden");
});
$("resetForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const email = $("resetEmail").value.trim();
  const { error } = await db.auth.resetPasswordForEmail(email, {
    redirectTo: "https://deltaacademy-byte.github.io/delta-deutsch-academy-GitHub--Repository-/"
  });
  if (error) return message($("resetMessage"), friendlyError(error));
  message($("resetMessage"), "যদি এই Email-এ অ্যাকাউন্ট থাকে, তাহলে রিসেট নির্দেশনা পাঠানো হবে।", true);
});

db.auth.onAuthStateChange((event) => {
  if (event === "PASSWORD_RECOVERY") {
    $("recoveryModal").classList.remove("hidden");
    $("newPassword").focus();
  }
});

$("recoveryForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const password = $("newPassword").value;
  const confirm = $("confirmNewPassword").value;
  if (password.length < 8) return message($("recoveryMessage"), "Password কমপক্ষে ৮ অক্ষরের হতে হবে।");
  if (password !== confirm) return message($("recoveryMessage"), "দুটি Password মিলছে না। আবার লিখুন।");
  const button = $("recoveryForm").querySelector("button[type=submit]");
  button.disabled = true;
  button.textContent = "পরিবর্তন হচ্ছে...";
  const { error } = await db.auth.updateUser({ password });
  button.disabled = false;
  button.textContent = "Password পরিবর্তন করুন →";
  if (error) return message($("recoveryMessage"), friendlyError(error));
  $("newPassword").value = "";
  $("confirmNewPassword").value = "";
  message($("recoveryMessage"), "Password সফলভাবে পরিবর্তন হয়েছে। এখন নতুন Password দিয়ে Login করুন।", true);
  setTimeout(() => {
    $("recoveryModal").classList.add("hidden");
    db.auth.signOut();
    showLogin();
  }, 1800);
});

async function loadDashboard() {
  showDashboard();
  $("studentName").textContent = currentUser?.user_metadata?.full_name || currentUser?.email?.split("@")[0] || "শিক্ষার্থী";
  const { data: profile } = await db.from("profiles").select("full_name").eq("id", currentUser.id).maybeSingle();
  if (profile?.full_name) $("studentName").textContent = profile.full_name;

  const { data: enrollments, error } = await db.from("enrollments")
    .select("course_id, courses(id,title,level,description,is_published)")
    .eq("student_id", currentUser.id);
  if (error) {
    $("courseGrid").innerHTML = '<div class="empty-state">কোর্স লোড করা যাচ্ছে না। Database schema ও RLS সেটআপ সম্পন্ন হয়েছে কি না যাচাই করো।</div>';
    return message($("dashboardMessage"), friendlyError(error));
  }
  const courses = (enrollments || []).map(x => x.courses).filter(Boolean).filter(c => c.is_published);
  $("courseCount").textContent = courses.length;
  $("courseGrid").innerHTML = "";
  if (!courses.length) {
    $("courseGrid").innerHTML = '<div class="empty-state">এখনো তোমার অ্যাকাউন্টে কোনো কোর্স যুক্ত করা হয়নি। Academy কর্তৃপক্ষের সঙ্গে যোগাযোগ করো।</div>';
    $("lessonList").innerHTML = '<div class="empty-state">কোর্সে ভর্তি হলে এখানে লেসন দেখা যাবে।</div>';
    $("lessonCount").textContent = "0";
    $("progressCount").textContent = "0%";
    return;
  }
  courses.forEach(course => {
    const card = document.createElement("button");
    card.className = "course-card";
    card.type = "button";
    card.innerHTML = '<span class="course-level"></span><h3></h3><p></p>';
    card.querySelector(".course-level").textContent = course.level || "GERMAN";
    card.querySelector("h3").textContent = course.title;
    card.querySelector("p").textContent = course.description || "কোর্সের লেসন দেখতে ক্লিক করো";
    card.addEventListener("click", () => selectCourse(course, card));
    $("courseGrid").appendChild(card);
  });
  await updateProgressStats(courses);
  if (courses.length) $("courseGrid").querySelector("button").click();
}

async function updateProgressStats(courses) {
  const ids = courses.map(c => c.id);
  const { data: lessons } = await db.from("lessons").select("id,course_id").in("course_id", ids).eq("is_published", true);
  const lessonIds = (lessons || []).map(l => l.id);
  $("lessonCount").textContent = lessonIds.length;
  if (!lessonIds.length) return $("progressCount").textContent = "0%";
  const { data: progress } = await db.from("lesson_progress").select("lesson_id").eq("student_id", currentUser.id).eq("is_completed", true).in("lesson_id", lessonIds);
  $("progressCount").textContent = Math.round(((progress || []).length / lessonIds.length) * 100) + "%";
}

async function selectCourse(course, card) {
  selectedCourse = course;
  document.querySelectorAll(".course-card").forEach(el => el.classList.remove("active"));
  card.classList.add("active");
  $("lessonTitle").textContent = course.title + " — লেসন ও রিসোর্স";
  $("resourceList").innerHTML = '<div class="empty-state">রিসোর্স লোড হচ্ছে...</div>';
  $("lessonList").innerHTML = '<div class="empty-state">লেসন লোড হচ্ছে...</div>';
  const { data: lessons, error } = await db.from("lessons").select("*")
    .eq("course_id", course.id).eq("is_published", true).order("sort_order");
  if (error) return $("lessonList").innerHTML = '<div class="empty-state">লেসন লোড করা যায়নি।</div>';
  if (!lessons?.length) $("lessonList").innerHTML = '<div class="empty-state">এই কোর্সে এখনো কোনো প্রকাশিত লেসন নেই।</div>';

  const { data: resources, error: resourceError } = await db.from("course_resources")
    .select("id,title,category,storage_path,description,sort_order")
    .eq("course_id", course.id).eq("is_published", true).order("sort_order");
  const resourceHost = $("resourceList");
  resourceHost.innerHTML = "";
  if (resourceError) {
    resourceHost.innerHTML = '<div class="empty-state">রিসোর্স লোড করা যায়নি। Storage ও Resource SQL সেটআপ যাচাই করুন।</div>';
  } else if (!resources?.length) {
    resourceHost.innerHTML = '<div class="empty-state">এই কোর্সে এখনো কোনো বই বা ইন্টার‌্যাকটিভ অ্যাপ প্রকাশ করা হয়নি।</div>';
  } else {
    for (const resource of resources) {
      const item = document.createElement("article");
      item.className = "lesson-item";
      const info = document.createElement("div");
      const title = document.createElement("h3");
      title.textContent = resource.title;
      const desc = document.createElement("p");
      desc.textContent = resource.description || ({app:"ইন্টার‌্যাকটিভ লার্নিং অ্যাপ",book:"ডিজিটাল বই",practice:"অনুশীলন",exam:"মডেল পরীক্ষা"}[resource.category] || "কোর্স রিসোর্স");
      info.append(title, desc);
      const action = document.createElement("div");
      action.className = "lesson-actions";
      const open = document.createElement("button");
      open.className = "resource-link";
      open.type = "button";
      open.textContent = "খুলুন ↗";
      open.addEventListener("click", async () => {
        // Open the tab synchronously during the click; opening only after await may be blocked.
        const resourceTab = window.open("about:blank", "_blank");
        if (!resourceTab) return message($("dashboardMessage"), "নতুন ট্যাব খোলা যাচ্ছে না। Browser-এর Pop-up অনুমতি দিন, তারপর আবার চেষ্টা করুন।");
        resourceTab.opener = null;
        open.disabled = true;
        open.textContent = "খোলা হচ্ছে...";
        const { data: signed, error: signedError } = await db.storage
          .from("dda-learning-content").createSignedUrl(resource.storage_path, 600);
        open.disabled = false;
        open.textContent = "খুলুন ↗";
        if (signedError) {
          resourceTab.close();
          return message($("dashboardMessage"), friendlyError(signedError));
        }
        resourceTab.location.replace(signed.signedUrl);
      });
      action.append(open);
      item.append(info, action);
      resourceHost.append(item);
    }
  }
  const { data: progress } = await db.from("lesson_progress").select("lesson_id,is_completed").eq("student_id", currentUser.id);
  const completed = new Set((progress || []).filter(p => p.is_completed).map(p => p.lesson_id));
  $("lessonList").innerHTML = "";
  lessons.forEach(lesson => {
    const row = document.createElement("article");
    row.className = "lesson-item";
    const info = document.createElement("div");
    const title = document.createElement("h3");
    title.textContent = lesson.title;
    const desc = document.createElement("p");
    desc.textContent = lesson.description || "জার্মান ভাষার লেসন";
    info.append(title, desc);
    const actions = document.createElement("div");
    actions.className = "lesson-actions";
    if (lesson.video_url) actions.append(makeLink(lesson.video_url, "ভিডিও দেখুন"));
    if (lesson.pdf_url) actions.append(makeLink(lesson.pdf_url, "PDF নোট"));
    const done = document.createElement("button");
    done.className = "complete-btn" + (completed.has(lesson.id) ? " done" : "");
    done.textContent = completed.has(lesson.id) ? "✓ সম্পন্ন" : "সম্পন্ন চিহ্নিত";
    done.addEventListener("click", () => markComplete(lesson.id, !completed.has(lesson.id), done));
    actions.append(done);
    row.append(info, actions);
    $("lessonList").appendChild(row);
  });
}
function makeLink(url, label) {
  const a = document.createElement("a");
  a.className = "resource-link";
  a.href = url;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  a.textContent = label;
  return a;
}
async function markComplete(lessonId, complete, button) {
  const { error } = await db.from("lesson_progress").upsert({
    student_id: currentUser.id, lesson_id: lessonId, is_completed: complete,
    completed_at: complete ? new Date().toISOString() : null
  }, { onConflict: "student_id,lesson_id" });
  if (error) return message($("dashboardMessage"), friendlyError(error));
  button.classList.toggle("done", complete);
  button.textContent = complete ? "✓ সম্পন্ন" : "সম্পন্ন চিহ্নিত";
  await loadDashboard();
}

db.auth.onAuthStateChange((_event, session) => {
  currentUser = session?.user || null;
  if (!currentUser) showLogin();
});
(async function init() {
  const { data: { session } } = await db.auth.getSession();
  if (session?.user) {
    currentUser = session.user;
    await loadDashboard();
  } else showLogin();
})();