import os
import sqlite3
import pandas as pd

# Define file paths
CSV_PATH = "data/mock_awin_feed.csv"
DB_PATH = "data/stylist.db"

def init_db():
    print("Loading AWIN product feed into SQLite...")
    
    # Read the CSV feed using pandas
    df = pd.read_csv(CSV_PATH)
    
    # Connect to local SQLite database (creates stylist.db if it doesn't exist)
    conn = sqlite3.connect(DB_PATH)
    
    # Write product data to the 'products' table
    df.to_sql("products", conn, if_exists="replace", index=False)
    
    # Create indexes for fast querying by category and brand
    cursor = conn.cursor()
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_category ON products(merchant_category);")
    cursor.execute("CREATE INDEX IF NOT EXISTS idx_brand ON products(brand_name);")
    
    conn.commit()
    conn.close()
    
    print("Success! Product data successfully stored in data/stylist.db")

if __name__ == "__main__":
    init_db()