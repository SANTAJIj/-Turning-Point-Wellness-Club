TURNING POINT WELLNESS CLUB APP
================================

या पॅकेजमध्ये:
- index.html, style.css, app.js
- firebase-config.js (तुमच्या दिलेल्या Web App Config सह)
- firestore.rules, firebase.json, manifest.json

महत्त्वाचे: हे Firebase जोडण्यासाठी तयार केलेले वेब अॅप पॅकेज आहे. प्रत्यक्ष वापरापूर्वी Firebase Console मध्ये Authentication आणि Firestore सुरू करून Firestore Rules प्रकाशित करणे आवश्यक आहे.

सेटअप:
1. Firebase Console > Authentication > Sign-in method > Phone सुरू करा.
2. Authentication > Settings > Authorized domains मध्ये तुमचा Hosting domain जोडा.
3. Firestore Database तयार करा.
4. firestore.rules मधील नियम Firebase Console > Firestore Database > Rules मध्ये पेस्ट करून Publish करा.
5. Firebase Hosting वर या फोल्डरमधील सर्व फाइल्स deploy करा.

पहिला Admin तयार करण्याची सुरक्षित पद्धत:
1. अॅपमधून स्वतःच्या मोबाइलवर OTP वापरून एकदा लॉगिन/नोंदणी करा.
2. Firebase Console > Authentication > Users मध्ये तुमचा UID कॉपी करा.
3. Firestore मध्ये users collection मध्ये त्या UID नावाचा document उघडा.
4. त्या document मधील role field ला "admin" करा (string).
5. पुन्हा अॅपमध्ये लॉगिन करा. Admin Dashboard दिसेल.

सुरक्षा:
- Firebase Web API key ही browser app config चा भाग आहे; ती server private key नाही.
- Service Account JSON / private key / OTP कुणालाही देऊ नका.
- Admin अधिकार फक्त Firestore मधील role='admin' किंवा 'staff' असलेल्या खात्याला द्या.
- नियम Publish न करता live customer data वापरू नका.

नोंद: फोन OTP साठी SMS quota, billing/anti-abuse checks लागू होऊ शकतात. वास्तविक फोनवरून चाचणी करा.
