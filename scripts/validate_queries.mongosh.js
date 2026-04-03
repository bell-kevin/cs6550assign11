const dbName = "northwind";
const dbref = db.getSiblingDB(dbName);

function assertEq(actual, expected, label) {
  if (actual !== expected) {
    throw new Error(`${label}: expected ${expected}, got ${actual}`);
  }
}

function assertDeepEq(actual, expected, label) {
  const a = EJSON.stringify(actual);
  const e = EJSON.stringify(expected);
  if (a !== e) {
    print(`Actual for ${label}: ${a}`);
    print(`Expected for ${label}: ${e}`);
    throw new Error(`${label}: result mismatch`);
  }
}

// Q1.1
const q11Count = dbref.orders.find({}).count();
assertEq(q11Count, 11, "Q1.1 order count");

// Q1.2
const q12 = dbref.orders.distinct(
  "products.ProductName",
  { "customer.CompanyName": "Hanari Carnes" }
).sort();
const q12Expected = [
  "Chartreuse verte",
  "Gorgonzola Telino",
  "Jack's New England Clam Chowder",
  "Louisiana Fiery Hot Pepper Sauce",
  "Manjimup Dried Apples",
  "Maxilaku"
];
assertDeepEq(q12, q12Expected, "Q1.2 products for Hanari Carnes");

// Q1.3
const q13 = dbref.orders.aggregate([
  { $match: { OrderDate: "1996-07-12", ShipCountry: "Switzerland" } },
  { $unwind: "$products" },
  {
    $project: {
      _id: 0,
      CustomerName: "$customer.CompanyName",
      ProductName: "$products.ProductName"
    }
  },
  { $sort: { CustomerName: 1, ProductName: 1 } }
]).toArray();
const q13Expected = [
  { CustomerName: "Richter Supermarkt", ProductName: "Chang" },
  { CustomerName: "Richter Supermarkt", ProductName: "Inlagd Sill" },
  { CustomerName: "Richter Supermarkt", ProductName: "Pavlova" },
  { CustomerName: "Richter Supermarkt", ProductName: "Raclette Courdavault" }
];
assertDeepEq(q13, q13Expected, "Q1.3 customer/product list");

// Q1.4
const q14 = dbref.orders.aggregate([
  { $match: { "Employee.Title": "Senior Sales Representative" } },
  {
    $group: {
      _id: "$customer.CustomerID",
      CustomerName: { $first: "$customer.CompanyName" }
    }
  },
  { $project: { _id: 0, CustomerID: "$_id", CustomerName: 1 } },
  { $sort: { CustomerID: 1 } }
]).toArray();
const q14Expected = [
  { CustomerName: "Ernst Handel", CustomerID: "ERNSH" },
  { CustomerName: "Hanari Carnes", CustomerID: "HANAR" },
  { CustomerName: "HILARION-Abastos", CustomerID: "HILAA" },
  { CustomerName: "Suprêmes délices", CustomerID: "SUPRD" },
  { CustomerName: "Victuailles en stock", CustomerID: "VICTE" },
  { CustomerName: "Wellington Importadora", CustomerID: "WELLI" }
];
assertDeepEq(q14, q14Expected, "Q1.4 senior sales rep customers");

// Q1.5
const q15 = dbref.orders.aggregate([
  { $group: { _id: "$Shipper.CompanyName", TotalOrders: { $sum: 1 } } },
  { $project: { _id: 0, ShipperCompanyName: "$_id", TotalOrders: 1 } },
  { $sort: { ShipperCompanyName: 1 } }
]).toArray();
const q15Expected = [
  { TotalOrders: 3, ShipperCompanyName: "Federal Shipping" },
  { TotalOrders: 3, ShipperCompanyName: "Speedy Express" },
  { TotalOrders: 5, ShipperCompanyName: "United Package" }
];
assertDeepEq(q15, q15Expected, "Q1.5 shipper totals");

// Q2.1
const q21 = dbref.orders.aggregate([
  { $unwind: "$products" },
  { $match: { "products.ProductName": { $in: ["Manjimup Dried Apples", "Chang"] } } },
  {
    $group: {
      _id: "$customer.CustomerID",
      CompanyName: { $first: "$customer.CompanyName" }
    }
  },
  { $project: { _id: 0, CustomerID: "$_id", CompanyName: 1 } },
  { $sort: { CompanyName: 1 } }
]).toArray();
const q21Expected = [
  { CompanyName: "Ernst Handel", CustomerID: "ERNSH" },
  { CompanyName: "Hanari Carnes", CustomerID: "HANAR" },
  { CompanyName: "Richter Supermarkt", CustomerID: "RICSU" },
  { CompanyName: "Toms Spezialitäten", CustomerID: "TOMSP" }
];
assertDeepEq(q21, q21Expected, "Q2.1 customers by product name filter");

// Q2.2
const q22 = dbref.orders.aggregate([
  { $group: { _id: "$ShipCountry", TotalOrders: { $sum: 1 } } },
  { $project: { _id: 0, ShipCountry: "$_id", TotalOrders: 1 } },
  { $sort: { TotalOrders: -1, ShipCountry: 1 } }
]).toArray();
const q22Expected = [
  { TotalOrders: 3, ShipCountry: "Brazil" },
  { TotalOrders: 2, ShipCountry: "France" },
  { TotalOrders: 2, ShipCountry: "Switzerland" },
  { TotalOrders: 1, ShipCountry: "Austria" },
  { TotalOrders: 1, ShipCountry: "Belgium" },
  { TotalOrders: 1, ShipCountry: "Germany" },
  { TotalOrders: 1, ShipCountry: "Venezuela" }
];
assertDeepEq(q22, q22Expected, "Q2.2 total orders by country");

print("All MongoDB assignment query checks passed.");
