import "dotenv/config";
import express from "express";
import mysql from "mysql2/promise";

const app = express();
const port = process.env.PORT || 3001;

app.set("view engine", "ejs");

app.use(express.static("public"));
app.use(express.urlencoded({ extended: true }));

const conn = await mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  port: Number(process.env.DB_PORT || 3306),
  connectionLimit: 5,
});

// Home page
app.get("/", (req, res) => {
  res.render("index");
});

// Test database connection
app.get("/dbTest", async (req, res) => {
  const sql = "SELECT NOW() AS currentTime";
  const [rows] = await conn.query(sql);

  res.send(rows);
});

// Display Add Author form
app.get("/author/new", (req, res) => {
  res.render("newAuthor");
});

// Add a new author
app.post("/author/new", async (req, res) => {
  const sql = `
    INSERT INTO q_authors
    (firstName, lastName, dob, dod, sex, profession, country, portrait, biography)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;

  const params = [
    req.body.fName,
    req.body.lName,
    req.body.birthDate,
    req.body.deathDate || null,
    req.body.sex,
    req.body.profession,
    req.body.country,
    req.body.portrait,
    req.body.biography,
  ];

  await conn.query(sql, params);

  res.render("newAuthor", {
    message: "Author added successfully!",
  });
});

app.get("/authors", async (req, res) => {
  const sql = `
    SELECT *
    FROM q_authors
    ORDER BY lastName, firstName
  `;

  const [rows] = await conn.query(sql);

  res.render("authorList", {
    authors: rows,
  });
});

app.get("/author/edit", async (req, res) => {
  const authorId = req.query.authorId;

  const sql = `
    SELECT *,
           DATE_FORMAT(dob, "%Y-%m-%d") AS dobISO,
           DATE_FORMAT(dod, "%Y-%m-%d") AS dodISO
    FROM q_authors
    WHERE authorId = ?
  `;

  const [rows] = await conn.query(sql, [authorId]);

  res.render("editAuthor", {
    authorInfo: rows,
  });
});

app.post("/author/edit", async (req, res) => {
  const sql = `
    UPDATE q_authors
    SET firstName = ?,
        lastName = ?,
        dob = ?,
        dod = ?,
        sex = ?,
        profession = ?,
        country = ?,
        portrait = ?,
        biography = ?
    WHERE authorId = ?
  `;

  const params = [
    req.body.fName,
    req.body.lName,
    req.body.dob,
    req.body.dod || null,
    req.body.sex,
    req.body.profession,
    req.body.country,
    req.body.portrait,
    req.body.biography,
    req.body.authorId
  ];

  await conn.query(sql, params);

  res.redirect("/authors");
});

app.get("/author/delete", async (req, res) => {
  const authorId = req.query.authorId;

  const sql = `
    DELETE FROM q_authors
    WHERE authorId = ?
  `;

  await conn.query(sql, [authorId]);

  res.redirect("/authors");
});

app.get("/quote/new", async (req, res) => {
  const sql = `
    SELECT authorId, firstName, lastName
    FROM q_authors
    ORDER BY lastName, firstName
  `;

  const [authors] = await conn.query(sql);

  res.render("newQuote", {
    authors
  });
});

app.post("/quote/new", async (req, res) => {
  const sql = `
    INSERT INTO q_quotes
    (quote, authorId, category, likes)
    VALUES (?, ?, ?, ?)
  `;

  const params = [
    req.body.quote,
    req.body.authorId,
    req.body.category,
    req.body.likes
  ];

  await conn.query(sql, params);

  const authorSql = `
    SELECT authorId, firstName, lastName
    FROM q_authors
    ORDER BY lastName, firstName
  `;

  const [authors] = await conn.query(authorSql);

  res.render("newQuote", {
    authors,
    message: "Quote added successfully!"
  });
});

app.get("/quotes", async (req, res) => {
  const sql = `
    SELECT q_quotes.quoteId,
           q_quotes.quote,
           q_quotes.category,
           q_quotes.likes,
           q_authors.firstName,
           q_authors.lastName
    FROM q_quotes
    NATURAL JOIN q_authors
    ORDER BY q_quotes.quoteId
  `;

  const [rows] = await conn.query(sql);

  res.render("quoteList", {
    quotes: rows
  });
});

app.get("/quote/edit", async (req, res) => {
  const quoteId = req.query.quoteId;

  const quoteSql = `
    SELECT *
    FROM q_quotes
    WHERE quoteId = ?
  `;

  const authorSql = `
    SELECT authorId, firstName, lastName
    FROM q_authors
    ORDER BY lastName, firstName
  `;

  const [quoteRows] = await conn.query(quoteSql, [quoteId]);
  const [authors] = await conn.query(authorSql);

  res.render("editQuote", {
    quoteInfo: quoteRows,
    authors
  });
});

app.post("/quote/edit", async (req, res) => {
  const sql = `
    UPDATE q_quotes
    SET quote = ?,
        authorId = ?,
        category = ?,
        likes = ?
    WHERE quoteId = ?
  `;

  const params = [
    req.body.quote,
    req.body.authorId,
    req.body.category,
    req.body.likes,
    req.body.quoteId
  ];

  await conn.query(sql, params);

  res.redirect("/quotes");
});

app.get("/quote/delete", async (req, res) => {
  const quoteId = req.query.quoteId;

  const sql = `
    DELETE FROM q_quotes
    WHERE quoteId = ?
  `;

  await conn.query(sql, [quoteId]);

  res.redirect("/quotes");
});

app.listen(port, "0.0.0.0", () => {
  console.log(`Server running at http://localhost:${port}`);
});
