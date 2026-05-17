# BELGERY Apple Liquid Glass Catalogue Site

This is a static GitHub Pages catalogue website powered by a Google Sheet.

## Files that must sit in the root of your GitHub repo

index.html
collections.html
products.html
custom-orders.html
style.css
script.js
assets/

Do not upload the whole folder inside another folder. The repo root must contain index.html directly.

## Google Sheet connection

The site is already connected in `script.js` to this sheet ID:

1tCFM2lEP1WcjPkLpbv6faU_A1uV0w7JRgJFRBYbhOzU

The site tries these CSV methods:
1. Google visualization CSV export
2. Google direct CSV export
3. The older published CSV fallback

For best reliability, make the sheet public:
File > Share > Publish to web > Sheet 1 > CSV > Publish
or Share > Anyone with the link can view.

## Required Google Sheet columns

id
name
collection
price
description
image1
image2
image3
image4
available
featured
sortOrder

## Image rules

Put product images here:
assets/products/

In the sheet, use only the file name:
tan-crossbody-1.jpg

Do not write:
assets/products/tan-crossbody-1.jpg

Good names:
tan-crossbody-1.jpg
brown-belt-1.jpg
work-bag-1.jpg

Bad names:
Tan Crossbody 1.JPG
work_bag_1.jpg
WhatsApp Image 2026.jpeg

## Collection filters

Collections are created automatically from the `collection` column.
Example values:
Bags
Belts
Wallets
Laptop Sleeves
Accessories

## Featured homepage products

Set `featured` to YES for products you want on the homepage.

## Hide a product

Set `available` to NO.

## GitHub Pages setup

Repo > Settings > Pages > Deploy from branch > main > /root

Then open:
https://yourusername.github.io/repo-name/
