/* Searchable reference sheets: developer cheat sheets, keyboard shortcuts, world codes and science tables.
   Each row is one line; columns are separated by "~". Click a row to copy it. */
'use strict';
(function () {
function ref(cat, name, desc, cols, data, copyCol = 0) {
  const rows = data.trim().split('\n').map(l => l.split('~').map(x => x.trim()));
  TB.add({ name, desc, cat, icon: cat === 'developer' ? 'terminal' : cat === 'science' ? 'cube' : 'table', pop: 150, tags: ['REFERENCE', 'CHEAT SHEET'], ref: { cols: cols.split('~'), rows, copyCol }, monoCols: [copyCol] });
}

ref('developer', 'Linux Command Cheat Sheet', 'The Linux commands you use every day, searchable', 'Command~What it does', `
ls -la~List all files with details, including hidden ones
cd <dir>~Change directory
pwd~Show the current directory
mkdir -p a/b~Create a folder and any missing parents
rm -r <dir>~Delete a folder and its contents
cp -r src dst~Copy files or folders
mv old new~Move or rename
touch file~Create an empty file or update its time
cat file~Print a file
less file~Page through a file
head -n 20 file~Show the first 20 lines
tail -f file~Follow a log as it grows
grep -rn "text" .~Search for text in all files, with line numbers
find . -name "*.js"~Find files by name
chmod +x file~Make a file executable
chmod 644 file~Owner can write, everyone can read
chown user:group file~Change the owner
ps aux~List running processes
top~Live view of CPU and memory use
kill -9 <pid>~Force stop a process
df -h~Free disk space
du -sh <dir>~Size of a folder
free -h~Memory usage
uname -a~System and kernel information
whoami~Current user name
sudo <command>~Run as administrator
tar -czvf a.tar.gz dir~Create a compressed archive
tar -xzvf a.tar.gz~Extract an archive
unzip file.zip~Extract a zip file
curl -O <url>~Download a file
wget <url>~Download a file
ssh user@host~Log in to a remote machine
scp file user@host:/path~Copy a file to a remote machine
ping host~Check a host is reachable
ss -tulpn~Show listening ports
ip a~Show network addresses
history~Show previous commands
ln -s target link~Create a symbolic link
wc -l file~Count lines
sort file | uniq -c~Count repeated lines
man <command>~Read the manual for a command
systemctl status <service>~Check a service
journalctl -u <service> -f~Follow a service log
crontab -e~Edit scheduled jobs
export VAR=value~Set an environment variable
`);
ref('developer', 'Docker Command Cheat Sheet', 'Common Docker commands for images, containers and Compose', 'Command~What it does', `
docker build -t name .~Build an image from the Dockerfile here
docker images~List local images
docker rmi <image>~Remove an image
docker pull <image>~Download an image
docker push <image>~Upload an image to a registry
docker run -d -p 8080:80 <image>~Run in the background and map a port
docker run -it <image> sh~Start an interactive shell in a new container
docker run --rm <image>~Remove the container when it exits
docker run -v $(pwd):/app <image>~Mount the current folder into the container
docker run -e KEY=value <image>~Pass an environment variable
docker ps~List running containers
docker ps -a~List all containers
docker stop <id>~Stop a container
docker start <id>~Start a stopped container
docker rm <id>~Delete a container
docker logs -f <id>~Follow container logs
docker exec -it <id> sh~Open a shell inside a running container
docker cp <id>:/path ./~Copy files out of a container
docker inspect <id>~Show full details as JSON
docker stats~Live resource usage
docker system prune~Delete unused containers, networks and images
docker volume ls~List volumes
docker network ls~List networks
docker compose up -d~Start the services in the compose file
docker compose down~Stop and remove them
docker compose logs -f~Follow logs of all services
docker compose build~Rebuild images
docker login~Sign in to a registry
docker tag src repo/name:v1~Give an image another name
`);
ref('developer', 'kubectl Cheat Sheet', 'Kubernetes commands for pods, deployments and debugging', 'Command~What it does', `
kubectl get pods~List pods in the current namespace
kubectl get pods -A~List pods in all namespaces
kubectl get svc~List services
kubectl get deployments~List deployments
kubectl get nodes~List cluster nodes
kubectl describe pod <name>~Detailed information and events for a pod
kubectl logs -f <pod>~Follow pod logs
kubectl logs <pod> --previous~Logs of the crashed previous container
kubectl exec -it <pod> -- sh~Open a shell in a pod
kubectl apply -f file.yaml~Create or update resources from a file
kubectl delete -f file.yaml~Delete the resources in a file
kubectl delete pod <name>~Delete a pod
kubectl scale deploy <name> --replicas=3~Change the number of copies
kubectl rollout status deploy/<name>~Watch a deployment roll out
kubectl rollout undo deploy/<name>~Roll back to the previous version
kubectl set image deploy/<name> app=img:v2~Update the container image
kubectl port-forward <pod> 8080:80~Reach a pod from your computer
kubectl get events --sort-by=.lastTimestamp~Recent cluster events
kubectl top pods~CPU and memory per pod
kubectl config get-contexts~List clusters you can use
kubectl config use-context <name>~Switch cluster
kubectl create namespace <name>~Create a namespace
kubectl get all -n <namespace>~Everything in a namespace
kubectl explain pod.spec~Documentation for a field
`);
ref('developer', 'Vim Cheat Sheet', 'Move, edit, search and save in Vim', 'Keys~Action', `
i~Insert before the cursor
a~Insert after the cursor
o~New line below and insert
O~New line above and insert
Esc~Return to normal mode
:w~Save
:q~Quit
:wq~Save and quit
:q!~Quit without saving
h j k l~Left, down, up, right
w~Next word
b~Previous word
0~Start of line
$~End of line
gg~Go to the top
G~Go to the bottom
:42~Go to line 42
x~Delete a character
dd~Delete (cut) a line
dw~Delete a word
D~Delete to end of line
yy~Copy a line
p~Paste after
P~Paste before
u~Undo
Ctrl+r~Redo
.~Repeat the last change
cw~Change a word
ciw~Change the word under the cursor
v~Select characters
V~Select lines
Ctrl+v~Select a block
>>~Indent line
<<~Unindent line
/text~Search forward
n~Next match
N~Previous match
:%s/old/new/g~Replace everywhere
:set number~Show line numbers
:e file~Open another file
:sp~Split window horizontally
:vsp~Split window vertically
`);
ref('developer', 'SQL Cheat Sheet', 'Everyday SQL statements with examples', 'SQL~What it does', `
SELECT * FROM users;~Read every column and row
SELECT name, email FROM users;~Read chosen columns
SELECT DISTINCT city FROM users;~Unique values only
WHERE age >= 18 AND city = 'Pune'~Filter rows
WHERE name LIKE 'A%'~Names starting with A
WHERE id IN (1, 2, 3)~Match a list
WHERE price BETWEEN 10 AND 50~Inclusive range
WHERE deleted_at IS NULL~Find missing values
ORDER BY created_at DESC~Sort newest first
LIMIT 10 OFFSET 20~Page through results
SELECT COUNT(*) FROM orders;~Count rows
SELECT city, SUM(total) FROM orders GROUP BY city;~Total per group
HAVING COUNT(*) > 5~Filter groups
INNER JOIN orders o ON o.user_id = u.id~Only rows that match in both tables
LEFT JOIN orders o ON o.user_id = u.id~All users, with orders if any
INSERT INTO users (name, age) VALUES ('Asha', 25);~Add a row
UPDATE users SET age = 26 WHERE id = 1;~Change rows (always use WHERE)
DELETE FROM users WHERE id = 1;~Remove rows (always use WHERE)
CREATE TABLE t (id INT PRIMARY KEY, name TEXT NOT NULL);~Create a table
ALTER TABLE users ADD COLUMN phone TEXT;~Add a column
DROP TABLE t;~Delete a table
CREATE INDEX idx_email ON users(email);~Speed up lookups
UNION~Combine results and remove duplicates
UNION ALL~Combine results and keep duplicates
CASE WHEN x > 0 THEN 'yes' ELSE 'no' END~Conditional value
COALESCE(nickname, name)~First value that is not NULL
WITH recent AS (SELECT * FROM orders) SELECT * FROM recent;~Common table expression
ROW_NUMBER() OVER (PARTITION BY city ORDER BY total DESC)~Rank within each group
BEGIN; ... COMMIT;~Run statements as one transaction
EXPLAIN SELECT ...~Show the query plan
`);
ref('developer', 'Python String Methods Reference', 'Python str methods with examples', 'Method~Result', `
s.upper()~Uppercase copy
s.lower()~Lowercase copy
s.title()~Capitalise Each Word
s.capitalize()~First letter uppercase, rest lower
s.swapcase()~Swap upper and lower case
s.strip()~Remove spaces at both ends
s.lstrip()~Remove spaces at the start
s.rstrip()~Remove spaces at the end
s.split(",")~List split on commas
s.splitlines()~List of lines
",".join(items)~Join a list with commas
s.replace("a", "b")~Replace every a with b
s.find("x")~Index of x, or -1
s.index("x")~Index of x, or an error
s.count("x")~How many times x appears
s.startswith("ab")~True if it begins with ab
s.endswith(".py")~True if it ends with .py
s.isdigit()~True if all digits
s.isalpha()~True if all letters
s.isalnum()~True if letters or digits
s.isspace()~True if only whitespace
s.zfill(5)~Pad with zeros to length 5
s.center(20, "-")~Centre with a fill character
s.ljust(10)~Pad on the right
s.rjust(10)~Pad on the left
s.partition(":")~Split into before, separator, after
s.casefold()~Aggressive lowercase for comparison
s.encode("utf-8")~Convert to bytes
f"{name!r}: {price:.2f}"~Formatted string
s[::-1]~Reverse the string
`);
ref('developer', 'Python List Methods Reference', 'Python list methods and common idioms', 'Code~Result', `
a.append(x)~Add x to the end
a.extend(b)~Add every item of b
a.insert(0, x)~Insert at a position
a.remove(x)~Remove the first x
a.pop()~Remove and return the last item
a.pop(0)~Remove and return the first item
a.index(x)~Position of x
a.count(x)~Number of times x appears
a.sort()~Sort in place
a.sort(key=len, reverse=True)~Sort by length, longest first
sorted(a)~New sorted list
a.reverse()~Reverse in place
a.copy()~Shallow copy
a.clear()~Remove everything
a[-1]~Last item
a[1:4]~Items 1 to 3
a[::2]~Every second item
len(a)~Number of items
sum(a)~Total of numbers
min(a), max(a)~Smallest and largest
[x * 2 for x in a if x > 0]~List comprehension
list(set(a))~Remove duplicates (order not kept)
list(dict.fromkeys(a))~Remove duplicates, keep order
enumerate(a)~Pairs of index and item
zip(a, b)~Pair items from two lists
`);
ref('developer', 'JavaScript Array Methods Reference', 'Array methods with what they return and whether they change the array', 'Method~What it does~Changes original?', `
map(fn)~New array of fn results~No
filter(fn)~New array of items that pass~No
reduce(fn, start)~Combine into one value~No
forEach(fn)~Run fn for each item~No
find(fn)~First item that passes~No
findIndex(fn)~Index of that item~No
findLast(fn)~Last item that passes~No
some(fn)~True if any item passes~No
every(fn)~True if all items pass~No
includes(x)~True if x is in the array~No
indexOf(x)~Index of x or -1~No
slice(a, b)~Copy part of the array~No
concat(b)~Join arrays into a new one~No
join(",")~Make a string~No
flat(depth)~Flatten nested arrays~No
flatMap(fn)~Map then flatten one level~No
toSorted(fn)~Sorted copy~No
toReversed()~Reversed copy~No
with(i, v)~Copy with one item replaced~No
at(-1)~Item counting from the end~No
entries()~Iterator of index and value~No
push(x)~Add to the end~Yes
pop()~Remove from the end~Yes
unshift(x)~Add to the start~Yes
shift()~Remove from the start~Yes
splice(i, n, ...items)~Remove and insert at a position~Yes
sort(fn)~Sort in place~Yes
reverse()~Reverse in place~Yes
fill(v)~Overwrite with a value~Yes
Array.from({length: 3}, (_, i) => i)~Create [0, 1, 2]~No
Array.isArray(x)~True if x is an array~No
`);
ref('developer', 'JavaScript String Methods Reference', 'String methods in JavaScript with examples', 'Method~What it does', `
s.length~Number of UTF-16 units
s.at(-1)~Last character
s.slice(0, 5)~Part of the string
s.substring(2, 6)~Characters between two positions
s.indexOf("a")~First position of a, or -1
s.lastIndexOf("a")~Last position of a
s.includes("abc")~True if it contains abc
s.startsWith("ab")~True if it begins with ab
s.endsWith(".js")~True if it ends with .js
s.split(",")~Array split on commas
s.replace("a", "b")~Replace the first match
s.replaceAll("a", "b")~Replace every match
s.match(/\\d+/g)~All matches of a pattern
s.matchAll(/(\\d+)/g)~Matches with groups
s.search(/[A-Z]/)~Position of the first match
s.trim()~Remove surrounding whitespace
s.trimStart()~Remove leading whitespace
s.padStart(5, "0")~Pad the start
s.padEnd(5, ".")~Pad the end
s.repeat(3)~Repeat the string
s.toUpperCase()~Uppercase
s.toLowerCase()~Lowercase
s.charCodeAt(0)~Character code
String.fromCharCode(65)~Character from a code
s.localeCompare(t)~Compare for sorting
s.normalize("NFC")~Unicode normalisation
[...s]~Array of real characters
`);
ref('developer', 'CSS Flexbox Cheat Sheet', 'Flexbox properties and their values', 'Property~What it does~Applies to', `
display: flex~Turn on flex layout~Container
flex-direction: row | column~Main axis direction~Container
flex-wrap: wrap~Let items move to new lines~Container
justify-content: center~Align along the main axis~Container
justify-content: space-between~Equal space between items~Container
justify-content: space-around~Equal space around items~Container
justify-content: space-evenly~Equal gaps everywhere~Container
align-items: center~Align across the cross axis~Container
align-items: stretch~Fill the cross axis (default)~Container
align-content: center~Align wrapped lines~Container
gap: 16px~Space between items~Container
flex: 1~Grow to share free space~Item
flex-grow: 2~Grow twice as fast as others~Item
flex-shrink: 0~Never shrink~Item
flex-basis: 200px~Starting size~Item
align-self: flex-end~Override alignment for one item~Item
order: -1~Move earlier visually~Item
margin-left: auto~Push an item to the far right~Item
min-width: 0~Allow a flex item to shrink below its content~Item
`);
ref('developer', 'CSS Grid Cheat Sheet', 'Grid properties with common patterns', 'Property~What it does', `
display: grid~Turn on grid layout
grid-template-columns: 1fr 1fr 1fr~Three equal columns
grid-template-columns: repeat(3, 1fr)~Same, shorter
grid-template-columns: repeat(auto-fit, minmax(200px, 1fr))~Responsive cards without media queries
grid-template-columns: 250px 1fr~Fixed sidebar and flexible main area
grid-template-rows: auto 1fr auto~Header, stretching body, footer
grid-template-areas: "head head" "side main"~Name the layout regions
grid-area: main~Place an item in a named area
grid-column: 1 / 3~Span columns 1 and 2
grid-column: span 2~Span two columns
grid-row: 2 / 4~Span rows
gap: 1rem~Space between cells
justify-items: center~Align items horizontally in cells
align-items: center~Align items vertically in cells
place-items: center~Both at once
justify-content: center~Align the whole grid horizontally
align-content: center~Align the whole grid vertically
grid-auto-flow: dense~Fill gaps with later items
grid-auto-rows: 100px~Height of automatic rows
`);
ref('developer', 'HTML Tags Reference', 'The HTML elements you use most', 'Tag~Purpose', `
<html>~Root of the page
<head>~Page information, not shown
<title>~Browser tab title
<meta>~Character set, viewport, description
<link>~Load stylesheets and icons
<script>~Load or write JavaScript
<body>~Visible content
<header>~Introductory content
<nav>~Navigation links
<main>~The main content, once per page
<section>~A themed section
<article>~Self-contained content
<aside>~Side content
<footer>~Footer content
<h1> to <h6>~Headings by importance
<p>~Paragraph
<a href>~Link
<img src alt>~Image with a text alternative
<ul>, <ol>, <li>~Lists
<table>, <tr>, <th>, <td>~Tables
<form>~Collects input
<input>~Form field of many types
<textarea>~Multi-line text field
<select>, <option>~Drop-down list
<button>~Clickable button
<label>~Name for a form field
<div>~Generic block container
<span>~Generic inline container
<strong>~Important text
<em>~Emphasised text
<br>~Line break
<hr>~Thematic break
<code>, <pre>~Code and preformatted text
<blockquote>~Quotation
<video>, <audio>~Media players
<canvas>~Draw graphics with JavaScript
<svg>~Vector graphics
<iframe>~Embed another page
<details>, <summary>~Expandable section
<dialog>~Popup box
<figure>, <figcaption>~Image with a caption
<template>~Markup to clone later
`);
ref('developer', 'HTML Entities Reference', 'Codes for symbols in HTML', 'Entity~Symbol~Name', `
&amp;~&~Ampersand
&lt;~<~Less than
&gt;~>~Greater than
&quot;~"~Double quote
&apos;~'~Apostrophe
&nbsp;~ ~Non-breaking space
&copy;~©~Copyright
&reg;~®~Registered
&trade;~™~Trademark
&euro;~€~Euro
&pound;~£~Pound
&yen;~¥~Yen
&cent;~¢~Cent
&#8377;~₹~Indian rupee
&deg;~°~Degree
&plusmn;~±~Plus or minus
&times;~×~Multiply
&divide;~÷~Divide
&frac12;~½~One half
&frac14;~¼~One quarter
&mdash;~—~Em dash
&ndash;~–~En dash
&hellip;~…~Ellipsis
&lsquo;~‘~Left single quote
&rsquo;~’~Right single quote
&ldquo;~“~Left double quote
&rdquo;~”~Right double quote
&bull;~•~Bullet
&middot;~·~Middle dot
&larr;~←~Left arrow
&rarr;~→~Right arrow
&uarr;~↑~Up arrow
&darr;~↓~Down arrow
&hearts;~♥~Heart
&check;~✓~Check mark
&star;~☆~Star
&infin;~∞~Infinity
&ne;~≠~Not equal
&le;~≤~Less or equal
&ge;~≥~Greater or equal
&radic;~√~Square root
&sum;~∑~Sum
&pi;~π~Pi
&alpha;~α~Alpha
&beta;~β~Beta
&sect;~§~Section
&para;~¶~Paragraph
`);
ref('developer', 'Markdown Cheat Sheet', 'Markdown syntax for headings, lists, links, tables and code', 'Markdown~Result', `
# Heading 1~Largest heading
## Heading 2~Second level heading
**bold**~Bold text
*italic*~Italic text
~~strikethrough~~~Crossed out text
[text](https://url)~Link
![alt](image.png)~Image
- item~Bullet list
1. item~Numbered list
- [ ] task~Unchecked task box
- [x] task~Checked task box
> quote~Block quote
\`code\`~Inline code
\`\`\`js~Start a code block with highlighting
---~Horizontal line
| A | B |~Table row
|---|---|~Table header separator
Two spaces at line end~Line break
\\*not italic\\*~Escape a symbol
Footnote[^1]~Footnote reference
`);
ref('developer', 'npm Command Cheat Sheet', 'npm commands for projects and packages', 'Command~What it does', `
npm init -y~Create package.json with defaults
npm install~Install all dependencies
npm install <pkg>~Add a dependency
npm install -D <pkg>~Add a development dependency
npm install -g <pkg>~Install a tool globally
npm uninstall <pkg>~Remove a package
npm update~Update within allowed versions
npm outdated~List packages with newer versions
npm run <script>~Run a script from package.json
npm start~Run the start script
npm test~Run the test script
npm ci~Clean install from the lock file
npm list --depth=0~List installed packages
npm view <pkg> version~Latest version on the registry
npm audit~Check for known vulnerabilities
npm audit fix~Apply safe fixes
npx <command>~Run a package without installing it
npm version patch~Bump the patch version
npm publish~Publish your package
npm login~Sign in to the registry
npm cache clean --force~Clear the cache
`);
ref('developer', 'Network Port Numbers', 'Well-known TCP and UDP ports and what uses them', 'Port~Service~Protocol', `
20~FTP data~TCP
21~FTP control~TCP
22~SSH and SFTP~TCP
23~Telnet~TCP
25~SMTP mail~TCP
53~DNS~TCP/UDP
67~DHCP server~UDP
68~DHCP client~UDP
69~TFTP~UDP
80~HTTP~TCP
110~POP3~TCP
123~NTP time~UDP
143~IMAP~TCP
161~SNMP~UDP
389~LDAP~TCP
443~HTTPS~TCP/UDP
445~SMB file sharing~TCP
465~SMTP over TLS~TCP
514~Syslog~UDP
587~Mail submission~TCP
636~LDAPS~TCP
993~IMAP over TLS~TCP
995~POP3 over TLS~TCP
1433~Microsoft SQL Server~TCP
1521~Oracle database~TCP
2049~NFS~TCP/UDP
2375~Docker (unencrypted)~TCP
3000~Common web dev server~TCP
3306~MySQL and MariaDB~TCP
3389~Remote Desktop~TCP/UDP
5173~Vite dev server~TCP
5432~PostgreSQL~TCP
5672~RabbitMQ~TCP
5900~VNC~TCP
6379~Redis~TCP
6443~Kubernetes API~TCP
8000~Common web dev server~TCP
8080~HTTP alternate~TCP
8443~HTTPS alternate~TCP
9092~Apache Kafka~TCP
9200~Elasticsearch~TCP
11211~Memcached~TCP/UDP
27017~MongoDB~TCP
`);
ref('developer', 'Big O Complexity Cheat Sheet', 'Time and space complexity of data structures and sorting', 'Algorithm or operation~Average time~Worst time~Space', `
Array access by index~O(1)~O(1)~O(n)
Array search~O(n)~O(n)~O(n)
Array insert or delete~O(n)~O(n)~O(n)
Linked list search~O(n)~O(n)~O(n)
Linked list insert at head~O(1)~O(1)~O(n)
Stack push and pop~O(1)~O(1)~O(n)
Queue add and remove~O(1)~O(1)~O(n)
Hash table lookup~O(1)~O(n)~O(n)
Hash table insert~O(1)~O(n)~O(n)
Binary search tree lookup~O(log n)~O(n)~O(n)
AVL or red-black tree lookup~O(log n)~O(log n)~O(n)
Binary heap insert~O(log n)~O(log n)~O(n)
Heap get minimum~O(1)~O(1)~O(n)
Binary search~O(log n)~O(log n)~O(1)
Bubble sort~O(n²)~O(n²)~O(1)
Insertion sort~O(n²)~O(n²)~O(1)
Selection sort~O(n²)~O(n²)~O(1)
Merge sort~O(n log n)~O(n log n)~O(n)
Quick sort~O(n log n)~O(n²)~O(log n)
Heap sort~O(n log n)~O(n log n)~O(1)
Counting sort~O(n + k)~O(n + k)~O(k)
Breadth-first search~O(V + E)~O(V + E)~O(V)
Depth-first search~O(V + E)~O(V + E)~O(V)
Dijkstra with a heap~O((V + E) log V)~O((V + E) log V)~O(V)
`);
ref('developer', 'CSS Units Reference', 'Absolute and relative CSS units explained', 'Unit~Relative to~Typical use', `
px~A device-independent pixel~Borders, fine detail
em~The element's font size~Padding that scales with text
rem~The root font size~Consistent sizing across the page
%~The parent's size~Fluid widths
vw~1% of viewport width~Full-width sections
vh~1% of viewport height~Full-height sections
vmin~1% of the smaller viewport side~Responsive squares
vmax~1% of the larger viewport side~Backgrounds
dvh~1% of the dynamic viewport height~Mobile full screen
ch~Width of the 0 character~Readable line length
ex~Height of the x character~Rare typography tweaks
lh~The element's line height~Vertical rhythm
fr~A share of free grid space~Grid columns
cm~Centimetres~Print
mm~Millimetres~Print
in~96 px~Print
pt~1/72 inch~Print type
cqw~1% of container width~Container queries
`);

ref('utilities', 'Windows Keyboard Shortcuts', 'Windows 10 and 11 shortcuts', 'Keys~Action', `
Win~Open Start
Win+E~Open File Explorer
Win+D~Show the desktop
Win+L~Lock the computer
Win+I~Open Settings
Win+R~Run dialog
Win+S~Search
Win+V~Clipboard history
Win+.~Emoji panel
Win+Shift+S~Screenshot a region
Win+PrtScn~Save a full screenshot
Win+Tab~Task view
Win+Left or Right~Snap a window to a side
Win+Up~Maximise window
Win+Ctrl+D~New virtual desktop
Win+Ctrl+Left or Right~Switch virtual desktop
Alt+Tab~Switch apps
Alt+F4~Close the window
Ctrl+Shift+Esc~Task Manager
Ctrl+C~Copy
Ctrl+X~Cut
Ctrl+V~Paste
Ctrl+Z~Undo
Ctrl+Y~Redo
Ctrl+A~Select all
Ctrl+F~Find
F2~Rename
F5~Refresh
Shift+Delete~Delete permanently
`);
ref('utilities', 'Mac Keyboard Shortcuts', 'macOS shortcuts for everyday work', 'Keys~Action', `
Cmd+C~Copy
Cmd+X~Cut
Cmd+V~Paste
Cmd+Z~Undo
Shift+Cmd+Z~Redo
Cmd+A~Select all
Cmd+F~Find
Cmd+S~Save
Cmd+P~Print
Cmd+Q~Quit the app
Cmd+W~Close the window
Cmd+Tab~Switch apps
Cmd+Space~Spotlight search
Cmd+Shift+3~Screenshot the whole screen
Cmd+Shift+4~Screenshot a region
Cmd+Shift+5~Screenshot and recording options
Option+Cmd+Esc~Force quit
Ctrl+Cmd+Q~Lock the screen
Cmd+H~Hide the app
Cmd+M~Minimise
Cmd+Comma~Settings for the app
Cmd+Delete~Move to Trash
Shift+Cmd+N~New folder in Finder
Cmd+Left or Right~Start or end of line
Option+Left or Right~Move one word
Fn+Delete~Forward delete
`);
ref('utilities', 'Excel Keyboard Shortcuts', 'Excel shortcuts for Windows', 'Keys~Action', `
Ctrl+Arrow~Jump to the edge of data
Ctrl+Shift+Arrow~Select to the edge of data
Ctrl+Space~Select the column
Shift+Space~Select the row
Ctrl+A~Select the current region
F2~Edit the cell
F4~Toggle $ references while typing a formula
Alt+Enter~New line inside a cell
Ctrl+Enter~Fill all selected cells
Ctrl+D~Fill down
Ctrl+R~Fill right
Ctrl+;~Insert today's date
Ctrl+Shift+:~Insert the current time
Alt+=~AutoSum
Ctrl+1~Format cells
Ctrl+Shift+1~Number format
Ctrl+Shift+4~Currency format
Ctrl+Shift+5~Percent format
Ctrl+Shift+L~Toggle filters
Ctrl+T~Create a table
Ctrl+Shift++~Insert cells
Ctrl+-~Delete cells
Ctrl+PgDn~Next sheet
Ctrl+PgUp~Previous sheet
Shift+F11~New sheet
Ctrl+\`~Show formulas
Ctrl+Z~Undo
Ctrl+S~Save
`);
ref('utilities', 'Excel Functions Reference', 'The most useful Excel formulas with examples', 'Formula~What it does', `
=SUM(A1:A10)~Add numbers
=AVERAGE(A1:A10)~Mean
=COUNT(A1:A10)~Count numbers
=COUNTA(A1:A10)~Count non-empty cells
=MAX(A1:A10)~Largest value
=MIN(A1:A10)~Smallest value
=IF(A1>=40,"Pass","Fail")~Choose by a condition
=IFS(A1>80,"A",A1>60,"B",TRUE,"C")~Several conditions
=AND(A1>0,B1>0)~True if all are true
=OR(A1>0,B1>0)~True if any is true
=SUMIF(A:A,"Pune",B:B)~Sum where a condition matches
=SUMIFS(C:C,A:A,"Pune",B:B,">100")~Sum with several conditions
=COUNTIF(A:A,"Yes")~Count matches
=COUNTIFS(A:A,"Yes",B:B,">5")~Count with several conditions
=VLOOKUP(E1,A:C,3,FALSE)~Find a value in a table
=XLOOKUP(E1,A:A,C:C,"Not found")~Modern lookup
=INDEX(C:C,MATCH(E1,A:A,0))~Flexible lookup
=LEFT(A1,3)~First characters
=RIGHT(A1,4)~Last characters
=MID(A1,2,5)~Characters from the middle
=LEN(A1)~Length of text
=TRIM(A1)~Remove extra spaces
=UPPER(A1)~Uppercase
=PROPER(A1)~Capitalise words
=CONCAT(A1," ",B1)~Join text
=TEXTJOIN(", ",TRUE,A1:A5)~Join with a separator
=TEXT(A1,"dd-mmm-yyyy")~Format as text
=TODAY()~Today's date
=NOW()~Date and time
=DATEDIF(A1,B1,"y")~Years between dates
=ROUND(A1,2)~Round to 2 decimals
=IFERROR(A1/B1,0)~Replace errors
=UNIQUE(A1:A20)~Unique values
=SORT(A1:B20,2,-1)~Sort by a column, descending
=FILTER(A1:C20,B1:B20>100)~Rows that match
=PMT(rate/12,months,-loan)~Loan EMI
`);
ref('utilities', 'Browser Keyboard Shortcuts', 'Shortcuts for Chrome, Edge and Firefox', 'Keys~Action', `
Ctrl+T~New tab
Ctrl+W~Close tab
Ctrl+Shift+T~Reopen closed tab
Ctrl+N~New window
Ctrl+Shift+N~New private window (Chrome and Edge)
Ctrl+Tab~Next tab
Ctrl+Shift+Tab~Previous tab
Ctrl+1 to 8~Jump to a tab
Ctrl+L~Select the address bar
Ctrl+D~Bookmark the page
Ctrl+Shift+B~Show bookmarks bar
Ctrl+H~History
Ctrl+J~Downloads
Ctrl+F~Find on page
Ctrl+R~Reload
Ctrl+Shift+R~Reload without cache
Ctrl++~Zoom in
Ctrl+-~Zoom out
Ctrl+0~Reset zoom
Ctrl+P~Print
Ctrl+Shift+Delete~Clear browsing data
F11~Full screen
F12~Developer tools
Alt+Left~Back
Alt+Right~Forward
`);
ref('utilities', 'Google Docs Keyboard Shortcuts', 'Shortcuts for writing in Google Docs', 'Keys~Action', `
Ctrl+B~Bold
Ctrl+I~Italic
Ctrl+U~Underline
Ctrl+Shift+V~Paste without formatting
Ctrl+K~Insert link
Ctrl+Alt+1~Heading 1
Ctrl+Alt+2~Heading 2
Ctrl+Alt+0~Normal text
Ctrl+Shift+7~Numbered list
Ctrl+Shift+8~Bulleted list
Ctrl+Shift+L~Align left
Ctrl+Shift+E~Centre
Ctrl+Shift+R~Align right
Ctrl+Shift+C~Word count
Ctrl+Alt+M~Add a comment
Ctrl+Enter~Page break
Ctrl+H~Find and replace
Ctrl+/~Show all shortcuts
Ctrl+Shift+S~Voice typing
Ctrl+Backslash~Clear formatting
`);
ref('utilities', 'Country Calling Codes', 'International dialling codes by country', 'Country~Dial code~ISO code', `
Afghanistan~+93~AF
Argentina~+54~AR
Australia~+61~AU
Austria~+43~AT
Bahrain~+973~BH
Bangladesh~+880~BD
Belgium~+32~BE
Bhutan~+975~BT
Brazil~+55~BR
Canada~+1~CA
Chile~+56~CL
China~+86~CN
Colombia~+57~CO
Czechia~+420~CZ
Denmark~+45~DK
Egypt~+20~EG
Ethiopia~+251~ET
Finland~+358~FI
France~+33~FR
Germany~+49~DE
Ghana~+233~GH
Greece~+30~GR
Hong Kong~+852~HK
Hungary~+36~HU
Iceland~+354~IS
India~+91~IN
Indonesia~+62~ID
Iran~+98~IR
Iraq~+964~IQ
Ireland~+353~IE
Israel~+972~IL
Italy~+39~IT
Japan~+81~JP
Jordan~+962~JO
Kenya~+254~KE
Kuwait~+965~KW
Malaysia~+60~MY
Maldives~+960~MV
Mexico~+52~MX
Morocco~+212~MA
Myanmar~+95~MM
Nepal~+977~NP
Netherlands~+31~NL
New Zealand~+64~NZ
Nigeria~+234~NG
Norway~+47~NO
Oman~+968~OM
Pakistan~+92~PK
Peru~+51~PE
Philippines~+63~PH
Poland~+48~PL
Portugal~+351~PT
Qatar~+974~QA
Romania~+40~RO
Russia~+7~RU
Saudi Arabia~+966~SA
Singapore~+65~SG
South Africa~+27~ZA
South Korea~+82~KR
Spain~+34~ES
Sri Lanka~+94~LK
Sweden~+46~SE
Switzerland~+41~CH
Taiwan~+886~TW
Tanzania~+255~TZ
Thailand~+66~TH
Turkey~+90~TR
Uganda~+256~UG
Ukraine~+380~UA
United Arab Emirates~+971~AE
United Kingdom~+44~GB
United States~+1~US
Vietnam~+84~VN
Zimbabwe~+263~ZW
`, 1);
ref('utilities', 'Currency Codes Reference', 'ISO 4217 currency codes and symbols', 'Code~Currency~Symbol', `
AED~UAE dirham~د.إ
ARS~Argentine peso~$
AUD~Australian dollar~A$
BDT~Bangladeshi taka~৳
BHD~Bahraini dinar~BD
BRL~Brazilian real~R$
CAD~Canadian dollar~C$
CHF~Swiss franc~CHF
CLP~Chilean peso~$
CNY~Chinese yuan~¥
COP~Colombian peso~$
CZK~Czech koruna~Kč
DKK~Danish krone~kr
EGP~Egyptian pound~E£
EUR~Euro~€
GBP~Pound sterling~£
GHS~Ghanaian cedi~GH₵
HKD~Hong Kong dollar~HK$
HUF~Hungarian forint~Ft
IDR~Indonesian rupiah~Rp
ILS~Israeli new shekel~₪
INR~Indian rupee~₹
ISK~Icelandic króna~kr
JPY~Japanese yen~¥
KES~Kenyan shilling~KSh
KRW~South Korean won~₩
KWD~Kuwaiti dinar~KD
LKR~Sri Lankan rupee~Rs
MAD~Moroccan dirham~DH
MXN~Mexican peso~$
MYR~Malaysian ringgit~RM
NGN~Nigerian naira~₦
NOK~Norwegian krone~kr
NPR~Nepalese rupee~Rs
NZD~New Zealand dollar~NZ$
OMR~Omani rial~OMR
PEN~Peruvian sol~S/
PHP~Philippine peso~₱
PKR~Pakistani rupee~Rs
PLN~Polish złoty~zł
QAR~Qatari riyal~QR
RON~Romanian leu~lei
RUB~Russian rouble~₽
SAR~Saudi riyal~SR
SEK~Swedish krona~kr
SGD~Singapore dollar~S$
THB~Thai baht~฿
TRY~Turkish lira~₺
TWD~New Taiwan dollar~NT$
UAH~Ukrainian hryvnia~₴
USD~US dollar~$
VND~Vietnamese dong~₫
ZAR~South African rand~R
`);
ref('utilities', 'Language Codes (ISO 639-1)', 'Two-letter language codes for websites and apps', 'Code~Language', `
af~Afrikaans
ar~Arabic
as~Assamese
bg~Bulgarian
bn~Bengali
ca~Catalan
cs~Czech
cy~Welsh
da~Danish
de~German
el~Greek
en~English
es~Spanish
et~Estonian
fa~Persian
fi~Finnish
fr~French
ga~Irish
gu~Gujarati
he~Hebrew
hi~Hindi
hr~Croatian
hu~Hungarian
id~Indonesian
is~Icelandic
it~Italian
ja~Japanese
kn~Kannada
ko~Korean
lt~Lithuanian
lv~Latvian
ml~Malayalam
mr~Marathi
ms~Malay
ne~Nepali
nl~Dutch
no~Norwegian
or~Odia
pa~Punjabi
pl~Polish
pt~Portuguese
ro~Romanian
ru~Russian
sa~Sanskrit
si~Sinhala
sk~Slovak
sl~Slovenian
sr~Serbian
sv~Swedish
sw~Swahili
ta~Tamil
te~Telugu
th~Thai
tl~Tagalog
tr~Turkish
uk~Ukrainian
ur~Urdu
vi~Vietnamese
zh~Chinese
zu~Zulu
`);
ref('utilities', 'Time Zone Abbreviations', 'Common time zone names and their UTC offsets', 'Abbreviation~Name~UTC offset', `
UTC~Coordinated Universal Time~+00:00
GMT~Greenwich Mean Time~+00:00
BST~British Summer Time~+01:00
WET~Western European Time~+00:00
CET~Central European Time~+01:00
CEST~Central European Summer Time~+02:00
EET~Eastern European Time~+02:00
EEST~Eastern European Summer Time~+03:00
MSK~Moscow Time~+03:00
EAT~East Africa Time~+03:00
SAST~South Africa Standard Time~+02:00
WAT~West Africa Time~+01:00
GST~Gulf Standard Time~+04:00
PKT~Pakistan Standard Time~+05:00
IST~India Standard Time~+05:30
NPT~Nepal Time~+05:45
BDT~Bangladesh Time~+06:00
ICT~Indochina Time~+07:00
CST (China)~China Standard Time~+08:00
SGT~Singapore Time~+08:00
HKT~Hong Kong Time~+08:00
AWST~Australian Western Standard Time~+08:00
JST~Japan Standard Time~+09:00
KST~Korea Standard Time~+09:00
ACST~Australian Central Standard Time~+09:30
AEST~Australian Eastern Standard Time~+10:00
AEDT~Australian Eastern Daylight Time~+11:00
NZST~New Zealand Standard Time~+12:00
NZDT~New Zealand Daylight Time~+13:00
HST~Hawaii Standard Time~-10:00
AKST~Alaska Standard Time~-09:00
PST~Pacific Standard Time~-08:00
PDT~Pacific Daylight Time~-07:00
MST~Mountain Standard Time~-07:00
MDT~Mountain Daylight Time~-06:00
CST~Central Standard Time (North America)~-06:00
CDT~Central Daylight Time~-05:00
EST~Eastern Standard Time~-05:00
EDT~Eastern Daylight Time~-04:00
AST~Atlantic Standard Time~-04:00
BRT~Brasília Time~-03:00
ART~Argentina Time~-03:00
`);
ref('utilities', 'Indian States and GST Codes', 'Indian states and union territories with capitals and GST state codes', 'State or UT~GST code~Capital', `
Jammu and Kashmir~01~Srinagar (summer), Jammu (winter)
Himachal Pradesh~02~Shimla
Punjab~03~Chandigarh
Chandigarh~04~Chandigarh
Uttarakhand~05~Dehradun
Haryana~06~Chandigarh
Delhi~07~New Delhi
Rajasthan~08~Jaipur
Uttar Pradesh~09~Lucknow
Bihar~10~Patna
Sikkim~11~Gangtok
Arunachal Pradesh~12~Itanagar
Nagaland~13~Kohima
Manipur~14~Imphal
Mizoram~15~Aizawl
Tripura~16~Agartala
Meghalaya~17~Shillong
Assam~18~Dispur
West Bengal~19~Kolkata
Jharkhand~20~Ranchi
Odisha~21~Bhubaneswar
Chhattisgarh~22~Raipur
Madhya Pradesh~23~Bhopal
Gujarat~24~Gandhinagar
Dadra and Nagar Haveli and Daman and Diu~26~Daman
Maharashtra~27~Mumbai
Karnataka~29~Bengaluru
Goa~30~Panaji
Lakshadweep~31~Kavaratti
Kerala~32~Thiruvananthapuram
Tamil Nadu~33~Chennai
Puducherry~34~Puducherry
Andaman and Nicobar Islands~35~Sri Vijaya Puram (Port Blair)
Telangana~36~Hyderabad
Andhra Pradesh~37~Amaravati
Ladakh~38~Leh
`, 1);
ref('utilities', 'Paper Sizes Reference', 'A, B and US paper dimensions', 'Size~Millimetres~Inches', `
A0~841 × 1189~33.1 × 46.8
A1~594 × 841~23.4 × 33.1
A2~420 × 594~16.5 × 23.4
A3~297 × 420~11.7 × 16.5
A4~210 × 297~8.3 × 11.7
A5~148 × 210~5.8 × 8.3
A6~105 × 148~4.1 × 5.8
A7~74 × 105~2.9 × 4.1
B4~250 × 353~9.8 × 13.9
B5~176 × 250~6.9 × 9.8
C4 envelope~229 × 324~9.0 × 12.8
C5 envelope~162 × 229~6.4 × 9.0
DL envelope~110 × 220~4.3 × 8.7
Letter~216 × 279~8.5 × 11
Legal~216 × 356~8.5 × 14
Tabloid~279 × 432~11 × 17
Executive~184 × 267~7.25 × 10.5
Business card (India / UK)~89 × 51 / 85 × 55~3.5 × 2 / 3.35 × 2.17
`);

ref('science', 'Physical Constants Table', 'Fundamental constants of physics with values and units', 'Constant~Symbol~Value~Unit', `
Speed of light~c~299 792 458~m/s
Planck constant~h~6.62607015e-34~J·s
Reduced Planck constant~ħ~1.054571817e-34~J·s
Gravitational constant~G~6.67430e-11~m³/(kg·s²)
Elementary charge~e~1.602176634e-19~C
Electron mass~mₑ~9.1093837015e-31~kg
Proton mass~mₚ~1.67262192369e-27~kg
Neutron mass~mₙ~1.67492749804e-27~kg
Avogadro constant~Nₐ~6.02214076e23~1/mol
Boltzmann constant~k~1.380649e-23~J/K
Molar gas constant~R~8.314462618~J/(mol·K)
Stefan-Boltzmann constant~σ~5.670374419e-8~W/(m²·K⁴)
Vacuum permittivity~ε₀~8.8541878128e-12~F/m
Vacuum permeability~μ₀~1.25663706212e-6~N/A²
Coulomb constant~kₑ~8.9875517923e9~N·m²/C²
Faraday constant~F~96485.33212~C/mol
Standard gravity~g~9.80665~m/s²
Standard atmosphere~atm~101325~Pa
Rydberg constant~R∞~10973731.568~1/m
Bohr radius~a₀~5.29177210903e-11~m
Atomic mass unit~u~1.66053906660e-27~kg
Wien displacement constant~b~2.897771955e-3~m·K
Fine-structure constant~α~0.0072973525693~
Astronomical unit~au~149597870700~m
Light year~ly~9.4607304725808e15~m
`, 2);
ref('science', 'SI Prefixes Table', 'Metric prefixes from quecto to quetta', 'Prefix~Symbol~Power of ten', `
quetta~Q~10^30
ronna~R~10^27
yotta~Y~10^24
zetta~Z~10^21
exa~E~10^18
peta~P~10^15
tera~T~10^12
giga~G~10^9
mega~M~10^6
kilo~k~10^3
hecto~h~10^2
deca~da~10^1
deci~d~10^-1
centi~c~10^-2
milli~m~10^-3
micro~µ~10^-6
nano~n~10^-9
pico~p~10^-12
femto~f~10^-15
atto~a~10^-18
zepto~z~10^-21
yocto~y~10^-24
ronto~r~10^-27
quecto~q~10^-30
`);
ref('science', 'Greek Alphabet', 'Greek letters with names and common uses', 'Upper~Lower~Name~Common use', `
Α~α~Alpha~Angles, fine-structure constant
Β~β~Beta~Angles, coefficients
Γ~γ~Gamma~Photons, Lorentz factor
Δ~δ~Delta~Change in a quantity
Ε~ε~Epsilon~Small value, permittivity
Ζ~ζ~Zeta~Damping ratio
Η~η~Eta~Efficiency, viscosity
Θ~θ~Theta~Angle
Ι~ι~Iota~Rarely used
Κ~κ~Kappa~Curvature, conductivity
Λ~λ~Lambda~Wavelength
Μ~μ~Mu~Micro, mean, friction
Ν~ν~Nu~Frequency
Ξ~ξ~Xi~Random variable
Ο~ο~Omicron~Rarely used
Π~π~Pi~3.14159, product
Ρ~ρ~Rho~Density
Σ~σ~Sigma~Sum, standard deviation
Τ~τ~Tau~Time constant, torque
Υ~υ~Upsilon~Particle physics
Φ~φ~Phi~Flux, golden ratio
Χ~χ~Chi~Chi-squared test
Ψ~ψ~Psi~Wave function
Ω~ω~Omega~Ohm, angular velocity
`, 1);
ref('science', 'Math Symbols Reference', 'Mathematical symbols and what they mean', 'Symbol~Meaning', `
+~Plus
−~Minus
×~Multiply
÷~Divide
±~Plus or minus
=~Equals
≠~Not equal
≈~Approximately equal
≡~Identical to
<~Less than
>~Greater than
≤~Less than or equal
≥~Greater than or equal
√~Square root
∛~Cube root
∑~Sum
∏~Product
∫~Integral
∂~Partial derivative
∇~Gradient (nabla)
∞~Infinity
∝~Proportional to
∈~Is an element of
∉~Is not an element of
⊂~Subset of
∪~Union
∩~Intersection
∅~Empty set
∀~For all
∃~There exists
¬~Not
∧~And
∨~Or
⇒~Implies
⇔~If and only if
∴~Therefore
°~Degree
‖x‖~Norm
|x|~Absolute value
n!~Factorial
`);
ref('science', 'Algebra and Geometry Formulas', 'Core school formulas on one searchable page', 'Formula~What it is', `
(a + b)² = a² + 2ab + b²~Square of a sum
(a − b)² = a² − 2ab + b²~Square of a difference
a² − b² = (a + b)(a − b)~Difference of squares
(a + b)³ = a³ + 3a²b + 3ab² + b³~Cube of a sum
a³ + b³ = (a + b)(a² − ab + b²)~Sum of cubes
a³ − b³ = (a − b)(a² + ab + b²)~Difference of cubes
x = (−b ± √(b² − 4ac)) / 2a~Quadratic formula
aᵐ · aⁿ = aᵐ⁺ⁿ~Multiply powers
log(ab) = log a + log b~Log of a product
log(aⁿ) = n log a~Log of a power
Sₙ = n/2 (2a + (n − 1)d)~Sum of an arithmetic series
Sₙ = a(rⁿ − 1)/(r − 1)~Sum of a geometric series
a² + b² = c²~Pythagoras
A = πr²~Area of a circle
C = 2πr~Circumference
A = ½bh~Area of a triangle
A = √(s(s−a)(s−b)(s−c))~Heron's formula
V = 4/3 πr³~Volume of a sphere
A = 4πr²~Surface area of a sphere
V = πr²h~Volume of a cylinder
V = 1/3 πr²h~Volume of a cone
d = √((x₂−x₁)² + (y₂−y₁)²)~Distance between points
y = mx + c~Straight line
sin²θ + cos²θ = 1~Pythagorean identity
a/sin A = b/sin B = c/sin C~Sine rule
c² = a² + b² − 2ab cos C~Cosine rule
d/dx xⁿ = n xⁿ⁻¹~Power rule
∫xⁿ dx = xⁿ⁺¹/(n+1) + C~Integral of a power
nCr = n! / (r!(n−r)!)~Combinations
P(A∪B) = P(A) + P(B) − P(A∩B)~Addition rule
`);
ref('science', 'Trigonometry Table', 'Sine, cosine and tangent of common angles', 'Angle~Radians~sin~cos~tan', `
0°~0~0~1~0
30°~π/6~1/2~√3/2~1/√3
45°~π/4~√2/2~√2/2~1
60°~π/3~√3/2~1/2~√3
90°~π/2~1~0~undefined
120°~2π/3~√3/2~−1/2~−√3
135°~3π/4~√2/2~−√2/2~−1
150°~5π/6~1/2~−√3/2~−1/√3
180°~π~0~−1~0
210°~7π/6~−1/2~−√3/2~1/√3
225°~5π/4~−√2/2~−√2/2~1
240°~4π/3~−√3/2~−1/2~√3
270°~3π/2~−1~0~undefined
300°~5π/3~−√3/2~1/2~−√3
315°~7π/4~−√2/2~√2/2~−1
330°~11π/6~−1/2~√3/2~−1/√3
360°~2π~0~1~0
`);
ref('science', 'Planets Data Table', 'Size, distance and orbit data for the eight planets', 'Planet~Diameter (km)~Distance from Sun (million km)~Year length~Gravity (m/s²)', `
Mercury~4,879~57.9~88 days~3.7
Venus~12,104~108.2~225 days~8.9
Earth~12,756~149.6~365.25 days~9.8
Mars~6,792~227.9~687 days~3.7
Jupiter~142,984~778.6~11.9 years~24.8
Saturn~120,536~1,433.5~29.5 years~10.4
Uranus~51,118~2,872.5~84 years~8.7
Neptune~49,528~4,495.1~165 years~11.2
`);
ref('science', 'Amino Acids Table', 'The 20 standard amino acids with codes and type', 'Amino acid~3-letter~1-letter~Type', `
Alanine~Ala~A~Nonpolar
Arginine~Arg~R~Positive
Asparagine~Asn~N~Polar
Aspartic acid~Asp~D~Negative
Cysteine~Cys~C~Polar
Glutamic acid~Glu~E~Negative
Glutamine~Gln~Q~Polar
Glycine~Gly~G~Nonpolar
Histidine~His~H~Positive
Isoleucine~Ile~I~Nonpolar
Leucine~Leu~L~Nonpolar
Lysine~Lys~K~Positive
Methionine~Met~M~Nonpolar
Phenylalanine~Phe~F~Nonpolar (aromatic)
Proline~Pro~P~Nonpolar
Serine~Ser~S~Polar
Threonine~Thr~T~Polar
Tryptophan~Trp~W~Nonpolar (aromatic)
Tyrosine~Tyr~Y~Polar (aromatic)
Valine~Val~V~Nonpolar
`, 2);
ref('science', 'Polyatomic Ions Table', 'Common polyatomic ions with formulas and charges', 'Ion~Formula~Charge', `
Ammonium~NH₄⁺~+1
Hydronium~H₃O⁺~+1
Acetate~CH₃COO⁻~−1
Bicarbonate~HCO₃⁻~−1
Chlorate~ClO₃⁻~−1
Chlorite~ClO₂⁻~−1
Cyanide~CN⁻~−1
Hydroxide~OH⁻~−1
Hypochlorite~ClO⁻~−1
Nitrate~NO₃⁻~−1
Nitrite~NO₂⁻~−1
Perchlorate~ClO₄⁻~−1
Permanganate~MnO₄⁻~−1
Carbonate~CO₃²⁻~−2
Chromate~CrO₄²⁻~−2
Dichromate~Cr₂O₇²⁻~−2
Oxalate~C₂O₄²⁻~−2
Peroxide~O₂²⁻~−2
Sulfate~SO₄²⁻~−2
Sulfite~SO₃²⁻~−2
Thiosulfate~S₂O₃²⁻~−2
Phosphate~PO₄³⁻~−3
Phosphite~PO₃³⁻~−3
`, 1);
})();
