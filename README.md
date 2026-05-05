# Ibile Mart Price Tag Studio

Small browser-based app for turning an Excel `.xlsx` sheet into branded printable product price tags.

## What it does

- Uploads an `.xlsx` file
- Detects likely columns for product name, price, barcode, and optional copy count
- Generates a print preview of price tags with barcodes
- Prints the tags with a printer-friendly layout
- Uses Ibile-inspired color accents and a subtle logo watermark

## Expected Excel format

The first sheet should have a header row. These common column names are detected automatically:

- `Name`, `Product Name`, `Product`, or `Item`
- `Price`, `Amount`, or `Selling Price`
- `Barcode`, `Bar Code`, `Code`, or `SKU`
- `Qty`, `Quantity`, `Copies`, `Labels`, or `Tags` (optional)

Example:

| Name | Price | Barcode |
| --- | ---: | --- |
| Ankara Gown | 18500 | 615112345678 |
| Leather Belt | 7500 | 615109876543 |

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
- If the `Barcode` cell contains leading zeroes, format that column as text in Excel so the zeroes are preserved.
- If no barcode value is provided, the app generates a fallback barcode value from the product name.