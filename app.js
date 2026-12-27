(() => {
  const $ = id => document.getElementById(id);
  const show = id => { document.querySelectorAll(".screen").forEach(s=>s.classList.toggle("active",s.id===id)); window.scrollTo(0,0); };
  const msg = (id, text, error=false) => { const el=$(id); if(el){el.textContent=text;el.classList.toggle("error",error);} };
  const config = window.FIREBASE_CONFIG;
  let auth, db, confirmation, currentUser, profile, recaptcha;
  const today = new Date().toISOString().slice(0,10);
  $("bookingDate").min = today;

  function setLoggedInUI(on) {
    $("logoutBtn").classList.toggle("hidden",!on);
    $("bottomNav").classList.toggle("hidden",!on);
  }
  function friendlyError(e) {
    const code = (e && e.code) || "";
    const map = {
      "auth/invalid-phone-number":"मोबाइल नंबर योग्य नाही.",
      "auth/too-many-requests":"खूप प्रयत्न झाले. थोड्या वेळाने पुन्हा प्रयत्न करा.",
      "auth/quota-exceeded":"Firebase SMS मर्यादा पूर्ण झाली आहे.",
      "auth/captcha-check-failed":"reCAPTCHA पडताळणी अयशस्वी. पुन्हा प्रयत्न करा.",
      "auth/invalid-verification-code":"OTP चुकीचा आहे.",
      "auth/code-expired":"OTP ची मुदत संपली. नवीन OTP मागवा.",
      "permission-denied":"परवानगी नाही. Firebase Firestore Rules तपासा."
    };
    return map[code] || (e && e.message) || "काहीतरी चुकले. पुन्हा प्रयत्न करा.";
  }
  async function getProfile(user) {
    const ref=db.collection("users").doc(user.uid), snap=await ref.get();
    return snap.exists ? snap.data() : null;
  }
  async function enterApp(user) {
    currentUser=user;
    try { profile=await getProfile(user); }
    catch(e){ alert("प्रोफाइल वाचता आले नाही: "+friendlyError(e)); return; }
    setLoggedInUI(true);
    if(!profile){ show("register"); return; }
    $("welcomeName").textContent=profile.name || "मित्रा";
    const admin = profile.role === "admin" || profile.role === "staff";
    $("toAdmin").classList.toggle("hidden",!admin);
    show("customer");
    loadCustomerData();
  }
  async function sendOtp() {
    const phone=$("phone").value.replace(/\D/g,"");
    if(!/^[6-9]\d{9}$/.test(phone)){msg("loginStatus","कृपया योग्य 10 अंकी भारतीय मोबाइल नंबर टाका.",true);return;}
    $("sendOtp").disabled=true;
    try {
      if(!recaptcha) recaptcha=new firebase.auth.RecaptchaVerifier("recaptcha-container",{size:"normal"});
      await recaptcha.render();
      confirmation=await auth.signInWithPhoneNumber("+91"+phone,recaptcha);
      $("shownPhone").textContent=phone; msg("otpStatus","OTP पाठवला आहे. SMS तपासा."); show("otp");
    } catch(e){msg("loginStatus",friendlyError(e),true); if(recaptcha){try{recaptcha.clear();}catch(_){} recaptcha=null;}}
    finally{$("sendOtp").disabled=false;}
  }
  async function verifyOtp() {
    const code=$("otpCode").value.trim();
    if(!/^\d{6}$/.test(code)){msg("otpStatus","6 अंकी OTP टाका.",true);return;}
    $("verifyOtp").disabled=true;
    try { const result=await confirmation.confirm(code); await enterApp(result.user); }
    catch(e){msg("otpStatus",friendlyError(e),true);}
    finally{$("verifyOtp").disabled=false;}
  }
  async function saveProfile() {
    const name=$("custName").value.trim(), city=$("custCity").value.trim();
    if(name.length<2 || !city){msg("registerMsg","कृपया नाव आणि शहर भरा.",true);return;}
    if(!$("consent").checked){msg("registerMsg","सेवा अपडेट्ससाठी संमती द्या.",true);return;}
    $("saveProfile").disabled=true;
    try {
      const data={name,city,phone:currentUser.phoneNumber||"",service:$("service").value,consent:true,role:"customer",createdAt:firebase.firestore.FieldValue.serverTimestamp()};
      await db.collection("users").doc(currentUser.uid).set(data);
      profile=data; $("welcomeName").textContent=name; $("toAdmin").classList.add("hidden"); show("customer"); loadCustomerData();
    } catch(e){msg("registerMsg",friendlyError(e),true);}
    finally{$("saveProfile").disabled=false;}
  }
  async function createBooking() {
    const date=$("bookingDate").value;
    if(!date || date<today){msg("bookingMsg","कृपया आजची किंवा पुढील तारीख निवडा.",true);return;}
    $("book").disabled=true;
    try {
      await db.collection("bookings").add({uid:currentUser.uid,customerName:profile.name||"",phone:currentUser.phoneNumber||"",service:$("bookingService").value,date,note:$("bookingNote").value.trim(),status:"pending",createdAt:firebase.firestore.FieldValue.serverTimestamp()});
      $("bookingNote").value=""; msg("bookingMsg","तुमची बुकिंग विनंती पाठवली आहे.");
      loadMyBookings();
    } catch(e){msg("bookingMsg",friendlyError(e),true);}
    finally{$("book").disabled=false;}
  }
  function safe(text){return String(text??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
  function dateText(ts){try{return ts&&ts.toDate?ts.toDate().toLocaleString("mr-IN"):"";}catch(_){return "";}}
  async function loadCustomerData(){
    loadMyBookings(); loadPosts();
  }
  async function loadMyBookings(){
    const box=$("myBookings"); box.textContent="लोड होत आहे…";
    try{
      const snap=await db.collection("bookings").where("uid","==",currentUser.uid).limit(30).get();
      if(snap.empty){box.textContent="अजून बुकिंग केलेली नाही.";return;}
      box.innerHTML=snap.docs.map(d=>{const b=d.data();return `<article class="listitem"><b>${safe(b.service)}</b><span>${safe(b.date)} • ${safe(b.status)}</span><small>${safe(b.note||"")}</small></article>`;}).join("");
    }catch(e){box.textContent=friendlyError(e);}
  }
  async function loadPosts(){
    const box=$("customerPosts"); box.textContent="लोड होत आहे…";
    try{
      const snap=await db.collection("posts").orderBy("createdAt","desc").limit(20).get();
      if(snap.empty){box.textContent="नवीन पोस्ट उपलब्ध झाल्यावर येथे दिसतील.";return;}
      box.innerHTML=snap.docs.map(d=>{const p=d.data();return `<article class="post"><b>${safe(p.title)}</b><p>${safe(p.body)}</p><small>${safe(dateText(p.createdAt))}</small></article>`;}).join("");
    }catch(e){box.textContent=friendlyError(e);}
  }
  async function loadAdmin(){
    if(!profile || !["admin","staff"].includes(profile.role)){show("customer");return;}
    try{
      const [users, bookings, posts]=await Promise.all([
        db.collection("users").limit(200).get(),db.collection("bookings").limit(200).get(),db.collection("posts").limit(100).get()
      ]);
      $("memberCount").textContent=users.size; $("bookingCount").textContent=bookings.size; $("postCount").textContent=posts.size;
      $("memberList").innerHTML=users.empty?"ग्राहक नाहीत.":users.docs.map(d=>{const u=d.data();return `<article class="listitem"><b>${safe(u.name||"नाव नाही")}</b><span>${safe(u.phone||"")} • ${safe(u.city||"")}</span><small>${safe(u.service||"")} · ${safe(u.role||"customer")}</small></article>`;}).join("");
      $("bookingList").innerHTML=bookings.empty?"बुकिंग नाहीत.":bookings.docs.map(d=>{const b=d.data();return `<article class="listitem"><b>${safe(b.customerName)} — ${safe(b.service)}</b><span>${safe(b.phone)} • ${safe(b.date)}</span><small>${safe(b.note||"")} · स्थिती: ${safe(b.status)}</small><div class="actions"><button data-status="confirmed" data-id="${d.id}" class="mini">स्वीकारा</button><button data-status="completed" data-id="${d.id}" class="mini">पूर्ण</button><button data-status="rejected" data-id="${d.id}" class="mini danger">नाकारा</button></div></article>`;}).join("");
    }catch(e){msg("postMsg",friendlyError(e),true);}
  }
  async function publishPost(){
    const title=$("postTitle").value.trim(), body=$("postBody").value.trim();
    if(!title||!body){msg("postMsg","शीर्षक आणि माहिती दोन्ही भरा.",true);return;}
    $("publish").disabled=true;
    try{await db.collection("posts").add({title,body,author:currentUser.uid,createdAt:firebase.firestore.FieldValue.serverTimestamp()});$("postTitle").value="";$("postBody").value="";msg("postMsg","पोस्ट प्रकाशित झाली.");loadAdmin();}
    catch(e){msg("postMsg",friendlyError(e),true);}
    finally{$("publish").disabled=false;}
  }
  document.addEventListener("click",async e=>{
    const go=e.target.closest("[data-go]"); if(go){show(go.dataset.go);return;}
    const status=e.target.closest("[data-status]"); if(status){
      try{await db.collection("bookings").doc(status.dataset.id).update({status:status.dataset.status,updatedAt:firebase.firestore.FieldValue.serverTimestamp()});loadAdmin();}
      catch(err){alert(friendlyError(err));}
    }
    const scroll=e.target.closest("[data-scroll]"); if(scroll){document.querySelector(scroll.dataset.scroll==="booking"?"#book":"#customer .tiles").scrollIntoView({behavior:"smooth"});}
  });
  $("sendOtp").addEventListener("click",sendOtp); $("verifyOtp").addEventListener("click",verifyOtp);
  $("saveProfile").addEventListener("click",saveProfile); $("book").addEventListener("click",createBooking);
  $("publish").addEventListener("click",publishPost); $("toAdmin").addEventListener("click",()=>{show("admin");loadAdmin();});
  $("backCustomer").addEventListener("click",()=>show("customer"));
  $("logoutBtn").addEventListener("click",()=>auth.signOut());
  $("langBtn").addEventListener("click",()=>alert("मराठी ही सध्या मुख्य भाषा आहे."));
  try{
    if(!config || !config.apiKey) throw new Error("Firebase Config सापडले नाही.");
    firebase.initializeApp(config); auth=firebase.auth(); db=firebase.firestore();
    auth.onAuthStateChanged(user=>{if(user)enterApp(user);else{currentUser=null;profile=null;setLoggedInUI(false);show("login");}});
  }catch(e){msg("loginStatus",e.message,true);}
})();