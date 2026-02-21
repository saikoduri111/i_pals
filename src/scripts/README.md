
# Scripts for Nifty Trader

This directory contains Python scripts for performing backend data generation tasks for the Nifty Trader application.

## generate_butterfly_effect.py

This script is the core of the "Butter Fly Effect" feature. It performs the following actions:

1.  **Downloads Data**: Fetches the last ~90 days of end-of-day stock data for NIFTY 50 and NIFTY Next 50 constituents using the `yfinance` library.
2.  **Computes Metrics**: Calculates several technical indicators for each stock, including returns, volatility, z-score, volume ratios, and moving averages.
3.  **Fetches News**: Scrapes recent news headlines for each stock from Bing News to gauge market sentiment.
4.  **Generates Signals**: Uses an interpretable scoring model to combine technical metrics and news sentiment into a final BUY, SELL, or HOLD signal for each stock. It also generates a confidence score and a detailed justification.
5.  **Saves to Firestore**: Uploads the results to your Firestore database under the `butterfly_effect` collection, with the document ID set to the current date (e.g., `2024-07-27`).

---

### How to Run the Script

This script is designed to be run locally from your machine (or a server environment) on a daily basis to keep your app's data fresh.

#### 1. Setup Your Python Environment

First, you need to install the required Python packages.

```bash
# It's recommended to use a virtual environment
python -m venv venv
source venv/bin/activate  # On Windows use `venv\Scripts\activate`

# Install dependencies
pip install yfinance pandas numpy requests beautifulsoup4 lxml "firebase-admin>=6.0.0"
```

#### 2. Configure Firebase Admin SDK

To allow the script to write to your Firestore database, you need to give it administrative credentials.

1.  **Generate a Private Key File**:
    *   Go to your [Firebase Console](https://console.firebase.google.com/).
    *   Select your project (`nexuslink-a3120`).
    *   Click the gear icon next to "Project Overview" and select **Project settings**.
    *   Go to the **Service accounts** tab.
    *   Click the **"Generate new private key"** button. A JSON file will be downloaded.

2.  **Save the Key**:
    *   Rename the downloaded JSON file to `serviceAccountKey.json`.
    *   **IMPORTANT**: Place this `serviceAccountKey.json` file inside this `src/scripts` directory, right next to the Python script.
    *   **SECURITY NOTE**: This key file grants full admin access to your Firebase project. **Do not** commit it to a public Git repository. The `.gitignore` file in this project is already configured to ignore `serviceAccountKey.json`.

#### 3. Run the Script

Once your environment is set up and the service account key is in place, you can run the script.

```bash
# Make sure you are in the src/scripts directory
# and your virtual environment is activated

python generate_butterfly_effect.py
```

The script will print its progress to the console and will notify you when it has successfully written the data to Firestore. The data will then be immediately visible on the "Butter Fly Effect" page in your web application.

You should plan to run this script once per day after the Indian stock markets have closed to provide fresh daily signals to your users.
