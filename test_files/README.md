# Test files

Sample files for checking the file uploads of a study group (the **Files** tab on a group page) by hand. They hold no real or personal data.

## How to use

1. Start the backend and the frontend.
2. Open a group you belong to, then open the **Files** tab.
3. Choose files from this folder and press **Upload**.

A file that is already shared in the group is refused. To repeat a test, delete the earlier copy first.

## Files that should upload

| File | What it checks |
|---|---|
| `1-notes.pdf` | PDF |
| `2-diagram.png` | PNG |
| `3-photo.jpg` | JPEG with the `.jpg` ending |
| `4-board.jpeg` | JPEG with the `.jpeg` ending |
| `5-assignment.docx` | Word |
| `6-slides.pptx` | PowerPoint |
| `7-reading-list.txt` | Plain text, with Bangla letters |
| `8-all-notes.zip` | A safe ZIP |

## Files that should be refused

| File | Why | Message on screen |
|---|---|---|
| `9-drawing.svg` | Type not allowed | This type is not allowed. Choose a PDF, PNG, JPEG, DOCX, PPTX, TXT, or ZIP file. |
| `10-picture-renamed.pdf` | A PNG picture renamed to `.pdf` | The file content does not match its name ending |
| `11-too-big.txt` | 1 byte over 10 MB | This file is too large (10.0 MB). The limit is 10 MB. |
| `12-zip-inside.zip` | A ZIP inside a ZIP | A ZIP file cannot hold another ZIP or archive |
| `13-zip-with-script.zip` | A ZIP with a `.bat` script | A ZIP file cannot hold programs or scripts |
| `14-copy-of-notes.pdf` | Same content as `1-notes.pdf` (upload that one first) | This file is already in this group as "1-notes.pdf" |

To choose `9-drawing.svg`, change the file type list in the file window to **All files**, or drag the file onto the upload box.

## The `many` folder

It holds 11 small text files, all different.

- **Box limit:** choose all 11. Only 10 are added, and a message says 1 file was not added.
- **Rate limit:** the server allows 10 uploads per minute. Upload 10 files, then upload the 11th right away. The page asks you to wait a minute.

## Keep the files unchanged

The `.gitattributes` file in this folder stops Git from changing line endings in the samples.
