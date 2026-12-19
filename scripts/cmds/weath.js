const axios = require("axios");

module.exports = {
  config: {
    name: "weath",
    aliases: ["weather", "abodawa"],
    version: "1.0",
    author: "JABED",
    countDown: 5,
    role: 0,
    description: { 
      en: "Check current weather for any city", 
      bn: "যেকোনো শহরের বর্তমান আবহাওয়া এবং তাপমাত্রা দেখুন" 
    },
    category: "group",
    guide: { 
      en: "{pn} <city name>\n   Example: {pn} Dhaka", 
      bn: "{pn} <শহরের নাম>\n   উদাহরণ: {pn} Dhaka" 
    }
  },

  langs: {
    en: {
      missingCity: "❌ Please provide a city name!\nExample: %1 Dhaka",
      loading: "⏳ Fetching weather data for *%1*...",
      error: "❌ Failed to fetch weather data. Please check the city name and try again.",
      result: "🌤️ Weather in *%1, %2*:\n\n🌡️ Temperature: %3°C (Feels like %4°C)\n☁️ Condition: %5\n💧 Humidity: %6%\n💨 Wind Speed: %7 km/h\n🌅 Sunrise: %8\n🌇 Sunset: %9"
    },
    bn: {
      missingCity: "❌ অনুগ্রহ করে একটি শহরের নাম দিন!\nউদাহরণ: %1 Dhaka",
      loading: "⏳ *%1* এর আবহাওয়া তথ্য আনা হচ্ছে...",
      error: "❌ আবহাওয়া তথ্য পাওয়া যায়নি। দয়া করে শহরের নাম সঠিক আছে কিনা চেক করুন।",
      result: "🌤️ *%1, %2* এর আবহাওয়া:\n\n🌡️ তাপমাত্রা: %3°C (অনুভব হয় %4°C)\n☁️ অবস্থা: %5\n💧 আর্দ্রতা: %6%\n💨 বাতাসের গতি: %7 কিমি/ঘণ্টা\n🌅 সূর্যোদয়: %8\n🌇 সূর্যাস্ত: %9"
    }
  },

  onStart: async function ({ message, args, getLang, commandName }) {
    const city = args.join(" ");
    if (!city) {
      return message.reply(getLang("missingCity", commandName));
    }

    const sendingMsg = await message.reply(getLang("loading", city));

    try {
      // Using wttr.in JSON API (free, no key required)
      const url = `https://wttr.in/${encodeURIComponent(city)}?format=j1`;
      const { data } = await axios.get(url, { timeout: 15000 });

      const current = data.current_condition[0];
      const area = data.nearest_area[0];

      const cityName = area.areaName[0].value;
      const country = area.country[0].value;
      const tempC = current.temp_C;
      const feelsLikeC = current.FeelsLikeC;
      const desc = current.weatherDesc[0].value;
      const humidity = current.humidity;
      const windSpeed = current.windspeedKmph;
      
      const astronomy = data.weather[0].astronomy[0];
      const sunrise = astronomy.sunrise;
      const sunset = astronomy.sunset;

      const replyText = getLang(
        "result",
        cityName,
        country,
        tempC,
        feelsLikeC,
        desc,
        humidity,
        windSpeed,
        sunrise,
        sunset
      );

      // Unsend loading message and send final result
      if (sendingMsg && sendingMsg.messageID) {
        await message.unsend(sendingMsg.messageID);
      }
      return message.reply(replyText);

    } catch (err) {
      console.error("weather command error:", err.message);
      if (sendingMsg && sendingMsg.messageID) {
        await message.unsend(sendingMsg.messageID);
      }
      return message.reply(getLang("error"));
    }
  }
};
