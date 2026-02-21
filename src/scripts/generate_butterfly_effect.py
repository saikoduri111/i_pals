
"""
nifty_eod_strong_justification.py (with Firestore Integration)

What this does:
- Downloads last ~90 days EOD OHLCV for NIFTY-50 constituents + NIFTY index (yfinance)
- Computes robust EOD indicators: last-day return, 20d vol, z-score, volume ratio,
  relative return vs NIFTY, MA20/MA50 trend
- Fetches best-effort recent headlines (Bing) and computes a simple headline sentiment & cause
- Builds an interpretable combined score from indicators and maps to BUY / SELL / HOLD
- Produces per-stock detailed justification text (numbers + news evidence) and a Confidence score
- Writes the final data to a Firestore collection named 'butterfly_effect' with the current date as the document ID.

NOTES:
- pip install required packages if not present
- This is analysis-only (no trading). Not investment advice.
- Headlines scraping is best-effort and may fail sometimes; script handles that gracefully.
- Requires a `serviceAccountKey.json` file in the same directory for Firestore authentication.
"""

# -----------------------
# Install required packages if running in Colab / fresh env
# -----------------------
import sys, subprocess, importlib
required = ["yfinance", "pandas", "numpy", "requests", "beautifulsoup4", "lxml", "firebase-admin"]
for pkg in required:
    try:
        importlib.import_module(pkg)
    except Exception:
        print(f"Installing {pkg} ...")
        subprocess.check_call([sys.executable, "-m", "pip", "install", pkg])

# -----------------------
# Imports
# -----------------------
import os, math, time, traceback
from datetime import datetime
import pandas as pd
import numpy as np
import requests
from bs4 import BeautifulSoup
import yfinance as yf
from typing import List, Dict, Tuple, Optional
import firebase_admin
from firebase_admin import credentials, firestore

# -----------------------
# Firebase Initialization
# -----------------------
def initialize_firestore():
    """Initializes Firestore client using a service account key."""
    try:
        # The serviceAccountKey.json file must be in the same directory as the script
        cred = credentials.Certificate("serviceAccountKey.json")
        firebase_admin.initialize_app(cred)
        print("Firebase Admin SDK initialized successfully.")
        return firestore.client()
    except Exception as e:
        print("Error initializing Firebase Admin SDK. Make sure 'serviceAccountKey.json' is present.")
        print(e)
        return None

# -----------------------
# Config / Parameters (tweakable)
# -----------------------
DAYS_LOOKBACK = 90           # calendar days for yfinance (~3 months)
ROLLING_WINDOW = 20          # for vol & med volume & MA20
Z_THRESHOLD = 2.0            # zscore cutoff used for candidate detection (not final decision)
TOP_NEWS_HEADLINES = 3
BATCH_SIZE = 10
SLEEP_BETWEEN_NEWS = 0.8
USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0 Safari/537.36"

# Hardcoded NIFTY-50 tickers -> company name map
TICKER_TO_NAME = {
    # --- NIFTY 50 ---
    "ADANIENT.NS": "Adani Enterprises Ltd",
    "ADANIPORTS.NS": "Adani Ports & SEZ Ltd",
    "APOLLOHOSP.NS": "Apollo Hospitals Enterprise Ltd",
    "ASIANPAINT.NS": "Asian Paints Ltd",
    "AXISBANK.NS": "Axis Bank Ltd",
    "BAJAJ-AUTO.NS": "Bajaj Auto Ltd",
    "BAJFINANCE.NS": "Bajaj Finance Ltd",
    "BAJAJFINSV.NS": "Bajaj Finserv Ltd",
    "BPCL.NS": "Bharat Petroleum Corporation Ltd",
    "BHARTIARTL.NS": "Bharti Airtel Ltd",
    "BRITANNIA.NS": "Britannia Industries Ltd",
    "CIPLA.NS": "Cipla Ltd",
    "COALINDIA.NS": "Coal India Ltd",
    "DIVISLAB.NS": "Divi's Laboratories Ltd",
    "DRREDDY.NS": "Dr. Reddy's Laboratories Ltd",
    "EICHERMOT.NS": "Eicher Motors Ltd",
    "GRASIM.NS": "Grasim Industries Ltd",
    "HCLTECH.NS": "HCL Technologies Ltd",
    "HDFCBANK.NS": "HDFC Bank Ltd",
    "HDFCLIFE.NS": "HDFC Life Insurance Co Ltd",
    "HEROMOTOCO.NS": "Hero MotoCorp Ltd",
    "HINDALCO.NS": "Hindalco Industries Ltd",
    "HINDUNILVR.NS": "Hindustan Unilever Ltd",
    "ICICIBANK.NS": "ICICI Bank Ltd",
    "ITC.NS": "ITC Ltd",
    "INDUSINDBK.NS": "IndusInd Bank Ltd",
    "INFY.NS": "Infosys Ltd",
    "JSWSTEEL.NS": "JSW Steel Ltd",
    "KOTAKBANK.NS": "Kotak Mahindra Bank Ltd",
    "LTIM.NS": "LTIMindtree Ltd",
    "LT.NS": "Larsen & Toubro Ltd",
    "M&M.NS": "Mahindra & Mahindra Ltd",
    "MARUTI.NS": "Maruti Suzuki India Ltd",
    "NESTLEIND.NS": "Nestle India Ltd",
    "NTPC.NS": "NTPC Ltd",
    "ONGC.NS": "Oil & Natural Gas Corporation Ltd",
    "POWERGRID.NS": "Power Grid Corporation of India Ltd",
    "RELIANCE.NS": "Reliance Industries Ltd",
    "SBILIFE.NS": "SBI Life Insurance Company Ltd",
    "SBIN.NS": "State Bank of India",
    "SUNPHARMA.NS": "Sun Pharmaceutical Industries Ltd",
    "TCS.NS": "Tata Consultancy Services Ltd",
    "TATACONSUM.NS": "Tata Consumer Products Ltd",
    "TATAMOTORS.NS": "Tata Motors Ltd",
    "TATASTEEL.NS": "Tata Steel Ltd",
    "TECHM.NS": "Tech Mahindra Ltd",
    "TITAN.NS": "Titan Company Ltd",
    "ULTRACEMCO.NS": "UltraTech Cement Ltd",
    "WIPRO.NS": "Wipro Ltd",
    "ABB.NS": "ABB India Ltd",
    "ADANIENSOL.NS": "Adani Energy Solutions Ltd",
    "ADANIGREEN.NS": "Adani Green Energy Ltd",
    "ADANIPOWER.NS": "Adani Power Ltd",
    "AMBUJACEM.NS": "Ambuja Cements Ltd",
    "BAJAJHLDNG.NS": "Bajaj Holdings & Investment Ltd",
    "BANKBARODA.NS": "Bank of Baroda",
    "BOSCHLTD.NS": "Bosch Ltd",
    "CANBK.NS": "Canara Bank",
    "CGPOWER.NS": "CG Power & Industrial Solutions Ltd",
    "CHOLAFIN.NS": "Cholamandalam Investment & Finance Company Ltd",
    "DABUR.NS": "Dabur India Ltd",
    "DLF.NS": "DLF Ltd",
    "DMART.NS": "Avenue Supermarts Ltd (DMart)",
    "GAIL.NS": "GAIL (India) Ltd",
    "GODREJCP.NS": "Godrej Consumer Products Ltd",
    "HAVELLS.NS": "Havells India Ltd",
    "HAL.NS": "Hindustan Aeronautics Ltd",
    "ICICIGI.NS": "ICICI Lombard General Insurance Co Ltd",
    "ICICIPRULI.NS": "ICICI Prudential Life Insurance Co Ltd",
    "INDHOTEL.NS": "Indian Hotels Company Ltd",
    "IOC.NS": "Indian Oil Corporation Ltd",
    "INDIGO.NS": "InterGlobe Aviation Ltd (IndiGo)",
    "NAUKRI.NS": "Info Edge (India) Ltd (Naukri)",
    "IRFC.NS": "IRFC Ltd",
    "JINDALSTEL.NS": "Jindal Steel & Power Ltd",
    "JSWENERGY.NS": "JSW Energy Ltd",
    "LICI.NS": "Life Insurance Corporation of India",
    "PIDILITIND.NS": "Pidilite Industries Ltd",
    "PFC.NS": "Power Finance Corporation Ltd",
    "PNB.NS": "Punjab National Bank",
    "RECLTD.NS": "REC Ltd",
    "MOTHERSON.NS": "Samvardhana Motherson International Ltd",
    "SHREECEM.NS": "Shree Cement Ltd",
    "SIEMENS.NS": "Siemens Ltd",
    "TATAPOWER.NS": "Tata Power Company Ltd",
    "TORNTPHARM.NS": "Torrent Pharmaceuticals Ltd",
    "TVSMOTOR.NS": "TVS Motor Company Ltd",
    "VBL.NS": "Varun Beverages Ltd",
    "VEDL.NS": "Vedanta Ltd",
    "ZYDUSLIFE.NS": "Zydus Lifesciences Ltd"
}

TICKERS = list(TICKER_TO_NAME.keys())
NIFTY_TICKER = "^NSEI"

HEADERS = {"User-Agent": USER_AGENT}

# -----------------------
# Helper: download EOD data (robust, batch)
# -----------------------
def download_eod_data(tickers: List[str], days_back: int = DAYS_LOOKBACK) -> Dict[str, pd.DataFrame]:
    period = f"{days_back}d"
    out = {}
    for i in range(0, len(tickers), BATCH_SIZE):
        batch = tickers[i:i+BATCH_SIZE]
        try:
            df = yf.download(batch, period=period, interval="1d", group_by="ticker", auto_adjust=False, progress=False)
            if isinstance(df.columns, pd.MultiIndex):
                for t in batch:
                    if t in df.columns:
                        tmp = df[t].dropna(how='all')
                        if not tmp.empty:
                            out[t] = tmp
            else:
                t = batch[0]
                tmp = df.dropna(how='all')
                if not tmp.empty:
                    out[t] = tmp
        except Exception as e:
            print("Download batch error:", e)
            traceback.print_exc()
        time.sleep(0.35)
    return out

# -----------------------
# Helper: compute EOD metrics for a ticker df
# -----------------------
def compute_metrics(df: pd.DataFrame) -> Optional[Dict]:
    try:
        if df is None or len(df) < 6:
            return None
        df = df.sort_index()
        close_last = float(df['Close'].iloc[-1])
        close_prev = float(df['Close'].iloc[-2])
        last_day_return_pct = (close_last / close_prev - 1.0) * 100.0
        df['ret'] = df['Close'].pct_change()
        vol20 = float(df['ret'].rolling(window=ROLLING_WINDOW, min_periods=5).std().iloc[-1]) * 100.0
        zscore = None
        if vol20 is None or math.isclose(vol20, 0.0) or np.isnan(vol20):
            zscore = np.nan
        else:
            zscore = last_day_return_pct / vol20
        last_vol = int(df['Volume'].iloc[-1]) if 'Volume' in df.columns and not np.isnan(df['Volume'].iloc[-1]) else np.nan
        prev_vols = df['Volume'].iloc[-(ROLLING_WINDOW+1):-1] if 'Volume' in df.columns and len(df) >= ROLLING_WINDOW+1 else pd.Series(dtype=float)
        vol_med = float(prev_vols.median()) if len(prev_vols) > 0 else np.nan
        vol_ratio = (last_vol / vol_med) if not np.isnan(vol_med) and vol_med > 0 else np.nan
        ma20 = float(df['Close'].rolling(window=20, min_periods=5).mean().iloc[-1]) if len(df)>=5 else np.nan
        ma50 = float(df['Close'].rolling(window=50, min_periods=20).mean().iloc[-1]) if len(df)>=25 else np.nan
        last_date = df.index[-1]
        return {
            "close_prev": close_prev,
            "close_last": close_last,
            "last_day_return_pct": last_day_return_pct,
            "vol20_pct": vol20,
            "zscore": zscore,
            "last_volume": last_vol,
            "volume_ratio": vol_ratio,
            "ma20": ma20,
            "ma50": ma50,
            "last_date": last_date
        }
    except Exception as e:
        return None

# -----------------------
# Best-effort news fetch (Bing fallback). Returns list of headlines (title,url,source)
# -----------------------
def fetch_headlines_bing(query: str, max_results: int = TOP_NEWS_HEADLINES) -> List[Dict]:
    results = []
    try:
        q = requests.utils.quote(query + " India")
        url = f"https://www.bing.com/news/search?q={q}&qft=sortbydate%3d%221%22"
        r = requests.get(url, headers=HEADERS, timeout=20)
        if r.status_code != 200:
            return results
        soup = BeautifulSoup(r.text, "lxml")
        cards = soup.select("div.news-card__wrap") + soup.select("div.news-card") + soup.select("a.title")
        seen = set()
        for c in cards:
            if len(results) >= max_results:
                break
            a = c.find('a') if hasattr(c, 'find') else None
            if a and a.get('href'):
                href = a.get('href')
                title = a.get_text(strip=True)
            else:
                if c.name == 'a' and c.get('href'):
                    href = c.get('href')
                    title = c.get_text(strip=True)
                else:
                    continue
            if not title or not href or href in seen:
                continue
            seen.add(href)
            source = ""
            s = c.find('div', {'class': 'source'})
            if s:
                source = s.get_text(" ", strip=True)
            results.append({"title": title, "url": href, "source": source})
    except Exception:
        pass
    return results

# -----------------------
# Very small headline sentiment & cause classifier (interpretable)
# -----------------------
POS_WORDS = {"beat","beats","upgrade","raised","gain","rally","profit","surge","soars","jumps","acquires","buyback","invest"}
NEG_WORDS = {"miss","missed","downgrade","cuts","decline","fall","drop","loss","fraud","probe","investigation","sebi","scam","selloff","sell"}
EARN_WORDS = {"quarter","q1","q2","q3","q4","earnings","results","profit","loss"}
POLICY_WORDS = {"rbi","reserve bank","repo","rate","inflation","policy","dovish","hawkish","tariff"}
REG_WORDS = {"sebi","investigation","probe","fraud","regulator"}

def headline_sentiment_and_cause(headlines: List[Dict]) -> Tuple[float, str, str]:
    if not headlines:
        return 0.0, "none", ""
    total_pos = 0
    total_neg = 0
    cause_counts = {"earnings":0,"policy":0,"regulatory":0,"corporate":0,"broker":0,"unknown":0}
    top_headline = headlines[0].get("title","")
    for h in headlines:
        txt = (h.get("title","") + " " + h.get("source","")).lower()
        words = set([w.strip(".,()") for w in txt.split()])
        pos_hits = len(words & POS_WORDS)
        neg_hits = len(words & NEG_WORDS)
        total_pos += pos_hits
        total_neg += neg_hits
        if any(k in txt for k in EARN_WORDS):
            cause_counts["earnings"] += 1
        elif any(k in txt for k in POLICY_WORDS):
            cause_counts["policy"] += 1
        elif any(k in txt for k in REG_WORDS):
            cause_counts["regulatory"] += 1
        elif any(k in txt for k in ["buyback","acquire","merger","stake","investment","deal","alliance","acquisition"]):
            cause_counts["corporate"] += 1
        elif any(k in txt for k in ["downgrade","rating","target","sell"]):
            cause_counts["broker"] += 1
        else:
            cause_counts["unknown"] += 1
    denom = total_pos + total_neg
    if denom == 0:
        sentiment = 0.0
    else:
        sentiment = (total_pos - total_neg) / denom
    cause_tag = max(cause_counts.items(), key=lambda x: x[1])[0]
    return float(sentiment), cause_tag, top_headline

# -----------------------
# Scoring logic (interpretable)
# -----------------------
def tanh_clip(x, scale=1.0):
    try:
        return math.tanh(x/scale)
    except Exception:
        return 0.0

WEIGHTS = { "return": 0.45, "volume": 0.20, "relative": 0.15, "trend": 0.15, "news": 0.05 }

def compute_combined_score(metrics: Dict, relative_return: float, sentiment: float) -> Tuple[float, Dict]:
    z = metrics.get('zscore', np.nan)
    if np.isnan(z):
        ret_comp = tanh_clip(metrics.get('last_day_return_pct',0.0)/5.0, scale=1.0)
    else:
        ret_comp = tanh_clip(z/3.0, scale=1.0)
    vol_ratio = metrics.get('volume_ratio', np.nan)
    lr = metrics.get('last_day_return_pct', 0.0)
    if np.isnan(vol_ratio) or vol_ratio <= 0:
        vol_comp = 0.0
    else:
        vol_score_raw = (vol_ratio - 1.0) / 2.0
        sign = 1.0 if lr >= 0 else -1.0
        vol_comp = sign * tanh_clip(vol_score_raw, scale=1.0)
    rel_comp = tanh_clip(relative_return/3.0, scale=1.0)
    ma20 = metrics.get('ma20', np.nan)
    ma50 = metrics.get('ma50', np.nan)
    if not np.isnan(ma20) and not np.isnan(ma50):
        trend_comp = 0.5 if ma20 > ma50 else -0.5
    else:
        trend_comp = 0.0
    news_comp = sentiment
    combined = (WEIGHTS['return'] * ret_comp + WEIGHTS['volume'] * vol_comp + WEIGHTS['relative'] * rel_comp + WEIGHTS['trend'] * trend_comp + WEIGHTS['news'] * news_comp)
    breakdown = { "ret_comp": ret_comp, "vol_comp": vol_comp, "rel_comp": rel_comp, "trend_comp": trend_comp, "news_comp": news_comp, "combined": combined }
    combined = max(-1.0, min(1.0, combined))
    breakdown['combined'] = combined
    return combined, breakdown

# -----------------------
# Decision mapping and justification authoring
# -----------------------
def decide_and_justify(ticker: str, company: str, metrics: Dict, nifty_return: Optional[float], headlines: List[Dict]) -> Dict:
    rel = None
    if nifty_return is not None and not np.isnan(metrics.get('last_day_return_pct', np.nan)):
        rel = metrics['last_day_return_pct'] - nifty_return
    else:
        rel = 0.0
    sentiment, cause_tag, top_head = headline_sentiment_and_cause(headlines)
    combined_score, breakdown = compute_combined_score(metrics, rel, sentiment)
    if combined_score >= 0.40:
        signal = "BUY"
    elif combined_score <= -0.40:
        signal = "SELL"
    else:
        signal = "HOLD"
    confidence = round(abs(combined_score) * 100.0, 1)
    parts = []
    parts.append(f"Signal: {signal} (Confidence: {confidence}%)")
    ld = metrics.get('last_day_return_pct', None)
    z = metrics.get('zscore', None)
    vol20 = metrics.get('vol20_pct', None)
    vr = metrics.get('volume_ratio', None)
    parts.append(f"- Price move (close-to-close): {ld:.2f}% | 20d vol: {vol20:.2f}% | z-score: {float(z):.2f}" if (ld is not None and vol20 is not None and z is not None and not np.isnan(z)) else f"- Price move: {ld}")
    parts.append(f"- Volume: last = {metrics.get('last_volume', 'NA')}; volume ratio vs 20d median = {vr:.2f}" if not np.isnan(vr) else f"- Volume: {metrics.get('last_volume','NA')} (no prior median)")
    parts.append(f"- Relative to NIFTY: stock moved {rel:.2f}% vs NIFTY {nifty_return:.2f}% (relative = {rel:.2f}%)" if nifty_return is not None else "- Relative vs NIFTY: N/A")
    ma20 = metrics.get('ma20', np.nan)
    ma50 = metrics.get('ma50', np.nan)
    if not np.isnan(ma20) and not np.isnan(ma50):
        trend_text = "bullish (MA20 > MA50)" if ma20 > ma50 else "bearish (MA20 < MA50)"
        parts.append(f"- Trend evidence: MA20={ma20:.2f} ; MA50={ma50:.2f} -> {trend_text}")
    else:
        parts.append("- Trend evidence: insufficient data for MA20/MA50")
    if headlines:
        parts.append(f"- News (top headline): \"{top_head}\"")
        parts.append(f"  -> Classified cause: {cause_tag} ; news sentiment score = {sentiment:.2f} (pos>neg -> + ; neg>pos -> -)")
    else:
        parts.append("- News: No recent headlines found (or fetch failed).")
    parts.append(f"- Scoring breakdown (components in [-1,1]): return={breakdown['ret_comp']:.3f}, volume={breakdown['vol_comp']:.3f}, relative={breakdown['rel_comp']:.3f}, trend={breakdown['trend_comp']:.3f}, news={breakdown['news_comp']:.3f}")
    parts.append(f"- Combined normalized score = {breakdown['combined']:.3f} (thresholds: >=+0.40 BUY ; <=-0.40 SELL ; else HOLD)")
    if signal == "BUY":
        noob = "BUY — strong positive price move + supporting volume/trend/news. Check open price + manage risk."
    elif signal == "SELL":
        noob = "SELL — substantial negative move with heavy volume or negative news. Avoid buying; consider trimming positions."
    else:
        noob = "HOLD — move not decisive; wait for clearer signals or confirm with further news."
    justification = " \n".join(parts)
    return {
        "Signal": signal,
        "Confidence": confidence,
        "Justification": justification,
        "Noob_Summary": noob,
        "Combined_Score": round(breakdown['combined'], 4),
        "Top_Headline": top_head,
    }
    
# -----------------------
# Function to save data to Firestore
# -----------------------
def save_to_firestore(db_client, data: List[Dict]):
    if not db_client:
        print("Firestore client not available. Skipping save.")
        return
    if not data:
        print("No data to save.")
        return
    
    # Use the date from the first signal as the document ID
    today_str = data[0].get("Last_Date")
    if not today_str:
        today_str = datetime.now().strftime("%Y-%m-%d")

    # The data to be stored in the document.
    doc_data = {
        "date": today_str,
        "signals": data
    }
    
    try:
        doc_ref = db_client.collection('butterfly_effect').document(today_str)
        doc_ref.set(doc_data)
        print(f"Successfully saved {len(data)} signals to Firestore document: butterfly_effect/{today_str}")
    except Exception as e:
        print("Error saving data to Firestore:", e)
        traceback.print_exc()

# -----------------------
# Main script
# -----------------------
def main():
    db = initialize_firestore()

    print("Downloading data (this may take 20-60s depending on network)...")
    all_data = download_eod_data(TICKERS + [NIFTY_TICKER], days_back=DAYS_LOOKBACK)
    if NIFTY_TICKER not in all_data:
        try:
            idx_df = yf.download(NIFTY_TICKER, period=f"{DAYS_LOOKBACK}d", interval="1d", progress=False)
            if not idx_df.empty:
                all_data[NIFTY_TICKER] = idx_df
        except Exception as e:
            print("Unable to download NIFTY data:", e)

    nifty_df = all_data.get(NIFTY_TICKER, None)
    nifty_return = None
    if nifty_df is not None and len(nifty_df) >= 2:
        nifty_prev = float(nifty_df['Close'].iloc[-2])
        nifty_last = float(nifty_df['Close'].iloc[-1])
        nifty_return = (nifty_last / nifty_prev - 1.0) * 100.0

    rows = []
    print("Computing metrics and signals for each ticker...")
    for t in TICKERS:
        company = TICKER_TO_NAME.get(t, t)
        df = all_data.get(t)
        if df is None or len(df) < 6:
            continue
        m = compute_metrics(df)
        if m is None:
            continue

        rel = (m['last_day_return_pct'] - nifty_return) if nifty_return is not None else np.nan
        headlines = []
        try:
            if (not np.isnan(m.get('zscore', np.nan)) and abs(m['zscore']) >= Z_THRESHOLD) or abs(m['last_day_return_pct']) >= 2.5:
                q = f"{company} {t.replace('.NS','')}"
                headlines = fetch_headlines_bing(q, max_results=TOP_NEWS_HEADLINES)
                time.sleep(SLEEP_BETWEEN_NEWS)
        except Exception:
            headlines = []
        
        decision = decide_and_justify(t, company, m, nifty_return, headlines)

        # Prepare row for Firestore (and potential CSV)
        rows.append({
            "Ticker": t,
            "Company": company,
            "Last_Date": m.get('last_date').strftime("%Y-%m-%d") if m.get('last_date') is not None else "",
            "Signal": decision['Signal'],
            "Confidence": decision['Confidence'],
            "Noob_Summary": decision['Noob_Summary'],
            "Top_Headline": decision['Top_Headline'],
            "Justification": decision['Justification'],
            "Combined_Score": decision['Combined_Score'],
        })

    df_out = pd.DataFrame(rows)
    df_out_sorted = df_out.sort_values(by='Combined_Score', key=lambda s: s.abs(), ascending=False).reset_index(drop=True)
    
    # Convert DataFrame to list of dicts for Firestore
    firestore_data = df_out_sorted.to_dict('records')

    # Save to Firestore
    save_to_firestore(db, firestore_data)

    print("\n--- Script Finished ---")


if __name__ == "__main__":
    main()
