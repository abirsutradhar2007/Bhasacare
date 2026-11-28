import { translateToEnglish } from "./services/translation.js";

const testTranslation = async () => {
  try {
    const bengaliText = "আমার নাম রাহুল। গত চার দিন ধরে আমার শরীর খুব একটা ভালো নেই। প্রথমে হালকা জ্বর হয়েছিল, কিন্তু গতকাল থেকে জ্বর অনেকটা বেড়ে গেছে। সেই সঙ্গে প্রচণ্ড মাথাব্যথা, গলা ব্যথা এবং দুর্বলতা অনুভব করছি। মাঝে মাঝে শুকনো কাশিও হচ্ছে। রাতে ঠিকমতো ঘুমাতে পারছি না এবং খাওয়ার রুচিও কমে গেছে। আমি গত দুই দিন ধরে প্যারাসিটামল খাচ্ছি, কিন্তু তেমন কোনো উন্নতি হচ্ছে না। আমার আগে কখনো এই ধরনের সমস্যা হয়নি। আমি জানতে চাই, আমার এই লক্ষণগুলো কতটা চিন্তার বিষয় এবং এখন আমার কী করা উচিত।";

    const result = await translateToEnglish(bengaliText);

    console.log("Original Bengali:", bengaliText);
    console.log("English Translation:", result.englishTranscript);
    console.log("Detected Language:", result.detectedLanguage);

  } catch (error) {
    console.error("Test failed:", error.message);
  }
};

testTranslation();