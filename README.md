# Ibile Mart Price Tag Studio

Small browser-based app for turning an Excel `.xlsx` sheet into branded printable product price tags.

## What it does

- Uploads an `.xlsx` file
- Detects likely columns for product name, price, SKU, and copy count
- Generates a print preview of price tags with barcodes
- Prints the tags with a printer-friendly layout
- Uses Ibile-inspired color accents and a subtle logo watermark

## Expected Excel format

The first sheet should have a header row. These common column names are detected automatically:

- `Product Name`, `Product`, `Name`, or `Item`
- `Price`, `Amount`, or `Selling Price`
- `SKU`, `Code`, or `Barcode` (optional)
- `Qty`, `Quantity`, `Copies`, `Labels`, or `Tags` (optional)

Example:

| Product Name | Price | SKU | Qty |
| --- | ---: | --- | ---: |
| Ankara Gown | 18500 | AG-101 | 2 |
| Leather Belt | 7500 | LB-204 | 1 |

## How to use

1. Install dependencies:

   ```bash
   npm install
   ```

2. Open `index.html` in a browser.

3. Upload your Excel file.

4. Confirm the columns and click **Generate tags**.

5. Click **Print tags** to print the preview.

## Notes

- The app reads only the first worksheet in the Excel file.
- If you do not have a quantity column, each row prints one tag.
- You can change the currency symbol before generating the tags.
- For safety, this version accepts `.xlsx` files only.
- When a SKU or product code exists, it is used for the barcode. Otherwise the app generates a fallback barcode value.