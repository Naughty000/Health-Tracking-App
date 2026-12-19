# Health & Nutrition Tracker

A calorie, water, exercise and weight tracker that runs entirely in the browser. Your data is saved in `localStorage`, so there is no account, no server and nothing to install.

![Dashboard](images/health_dashboard.png)


## Screenshots

<p align="center">
  <img src="images/calorie_counter.png" width="260" alt="Calories, macros and water">
  <img src="images/add_food.png" width="260" alt="Add food and food diary">
  <img src="images/activity.png" width="260" alt="Activity, weight and profile">
</p>

**Live demo:**

https://github.com/user-attachments/assets/fc5c01b6-fd80-4e86-a6cf-bc608416eda6


## What it does

You enter your age, sex, height, activity level and goal, and the app works out a daily calorie target and matching protein, carb, fat and fiber targets. Then you log what you eat, drink and do through the day, and the dashboard shows how far you are from those targets. If you would rather set your own calorie number, there is a field for that too.

**Logging food.** Search a built-in list of 29 common foods (it includes roti, daal, biryani and chai) or type in your own. Anything you enter by hand is saved so you can search for it next time. The last few foods you ate show up as one-tap chips, and "Copy yesterday" repeats a whole day. Entries are grouped into breakfast, lunch, dinner and snacks, and you can edit servings or delete anything.

<img src="images/add_food.png" width="300" alt="Add food and food diary">

**Activity.** Pick walking, running, cycling, swimming, strength training, yoga or HIIT and enter the minutes. Calories burned are estimated from your weight and are subtracted from your calories remaining.

**Water.** A row of glasses fills up as you add 250 ml at a time. The daily goal defaults to 2000 ml and you can change it.

**Weight.** Log your weight for any day. The chart shows your last 14 entries and the total change. If you have entered a height, BMI is shown too.

<img src="images/activity.png" width="300" alt="Activity, weight and profile">

**Progress.** The calorie ring shows what is left for the day, or how far over you are. Below it are macro bars, a short list of tips (low protein, low fiber, behind on water) and a logging streak. The 7-day chart at the bottom is clickable: tap a bar to jump to that day. You can also move between days with the arrows or the date picker.

<img src="images/calorie_counter.png" width="300" alt="Calories, macros and water">

**Everything else.** Dark mode, a layout that works on phones, a print view for the daily summary, and JSON export and import for backups. If you used the first version of this app, your old data is picked up automatically.

## Run it locally

Clone or download the project and open `index.html` in a browser. There is no build step.

The icons (Font Awesome) and the Inter font load from a CDN, so you need an internet connection for those. Without one the app still works, but the icons will be missing.

## Using it

1. Fill in the profile card, then log your weight once. The calorie goal needs both.
2. Add food from the Add food card. Search first; if the food is not there, type it in.
3. Log water and exercise as you go.
4. Use the arrows, the date picker or the 7-day chart to look at other days.
5. Press Export now and then. Browsers can clear `localStorage`, and a backup file is the only copy you control.

## How the numbers are calculated

- **Calorie goal:** the Mifflin-St Jeor equation gives your basal rate. That is multiplied by 1.2, 1.375, 1.55 or 1.725 for sedentary, light, moderate or very active. Then 500 kcal is subtracted for "lose weight" or 300 kcal added for "gain weight". The result never drops below 1200 kcal for women or 1500 kcal for men.
- **Macros:** 25% of calories from protein, 50% from carbs and 25% from fat, plus 14 g of fiber per 1000 kcal. The split is fixed for now.
- **Exercise:** calories burned = MET value x body weight in kg x hours. If no weight has been logged yet, it assumes 70 kg.
- **BMI:** weight in kg divided by height in metres squared.

## Project structure

```
health-tracker/
├── index.html    page shell
├── health.css    styles (light and dark themes, responsive, print)
├── health.js     app logic, one HealthTracker class
├── images/       screenshots used in this README
└── README.md
```

It is plain JavaScript, HTML and CSS with no framework and no dependencies.

## Known limitations

- Data lives in one browser on one device. Moving to another device means exporting and importing the JSON file.
- The food list is small and the values are approximate. Portion sizes are written into the food names, so check them against what you actually ate.
- The macro split is the same for everyone.
- There is no account system, so two people sharing a browser share the data.

## Ideas for later

- A bigger food database or a nutrition API, and barcode scanning
- Recipes built from several foods
- A goal-weight projection and monthly reports
- Offline support as an installable web app

## Disclaimer

The calorie and macro targets are estimates from general formulas. They are not medical advice. If you have a medical condition, are pregnant or are under 18, talk to a doctor or dietitian before changing how you eat.

## License

Free for personal and educational use.

## Author

Arooj Abbas, [github.com/Naughty000](https://github.com/Naughty000)
