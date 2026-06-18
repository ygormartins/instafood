import {
  DeleteCommand,
  GetCommand,
  PutCommand,
  QueryCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";
import { dynamoDb } from "../db/client.js";
import type {
  Product,
  ProductCursor,
  CreateProductInput,
  UpdateProductInput,
} from "../types.js";
import type { ProductRepository } from "./types.js";
import { TABLE_NAME } from "../db/tables.js";
import { v4 as uuuidV4 } from "uuid";

async function findAllByGroup(
  storeId: string,
  groupId: string,
  limit: number,
  cursor: ProductCursor | null
): Promise<Product[]> {
  const continuationToken = cursor
    ? {
        PK: `STORE#${storeId}`,
        SK: `GROUP#${groupId}#PRODUCT#${cursor.id}`,
      }
    : undefined;

  const queryCommand = new QueryCommand({
    TableName: TABLE_NAME,
    Limit: limit,
    ExclusiveStartKey: continuationToken,
    KeyConditionExpression: "PK = :PK AND begins_with(SK, :SK)",
    ExpressionAttributeValues: {
      ":PK": `STORE#${storeId}`,
      ":SK": `GROUP#${groupId}#PRODUCT#`,
    },
  });

  const { Items } = await dynamoDb.send(queryCommand);

  return (Items || []) as Product[];
}

async function findById(
  id: string,
  groupId: string,
  storeId: string
): Promise<Product | null> {
  const getCommand = new GetCommand({
    TableName: TABLE_NAME,
    Key: {
      PK: `STORE#${storeId}`,
      SK: `GROUP#${groupId}#PRODUCT#${id}`,
    },
  });

  const { Item } = await dynamoDb.send(getCommand);

  return Item as Product | null;
}

async function create(
  storeId: string,
  groupId: string,
  fields: CreateProductInput
): Promise<Product> {
  const id = uuuidV4();
  const product: Product = {
    PK: `STORE#${storeId}`,
    SK: `GROUP#${groupId}#PRODUCT#${id}`,
    id,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    description: fields.description || null,
    entity: "product",
    group_id: groupId,
    image_url: fields.image_url || null,
    price: fields.price,
    store_id: storeId,
    title: fields.title,
  };

  const putCommand = new PutCommand({
    TableName: TABLE_NAME,
    Item: product,
  });

  await dynamoDb.send(putCommand);

  return product;
}

async function update(
  id: string,
  groupId: string,
  storeId: string,
  fields: UpdateProductInput
): Promise<Product | null> {
  const { title, description, image_url, price } = fields;

  const updateExpressions = [];

  if (title !== undefined) {
    updateExpressions.push("title = :title");
  }

  if (description !== undefined) {
    updateExpressions.push("description = :description");
  }

  if (image_url !== undefined) {
    updateExpressions.push("image_url = :image_url");
  }

  if (price !== undefined) {
    updateExpressions.push("price = :price");
  }

  updateExpressions.push("updated_at = :updated_at");

  const updateExpression = "SET " + updateExpressions.join(", ");

  const updateCommand = new UpdateCommand({
    TableName: TABLE_NAME,
    Key: {
      PK: `STORE#${storeId}`,
      SK: `GROUP#${groupId}#PRODUCT#${id}`,
    },
    UpdateExpression: updateExpression,
    ExpressionAttributeValues: {
      ":title": title,
      ":description": description,
      ":image_url": image_url,
      ":price": price,
      ":updated_at": new Date().toISOString(),
    },
    ReturnValues: "ALL_NEW",
  });

  const { Attributes } = await dynamoDb.send(updateCommand);

  return Attributes as Product | null;
}

async function remove(
  id: string,
  groupId: string,
  storeId: string
): Promise<boolean> {
  const deleteCommand = new DeleteCommand({
    TableName: TABLE_NAME,
    ReturnValues: "ALL_OLD",
    Key: {
      PK: `STORE#${storeId}`,
      SK: `GROUP#${groupId}#PRODUCT#${id}`,
    },
  });

  const { Attributes } = await dynamoDb.send(deleteCommand);

  return !!Attributes;
}

// pg adapter implementing the ProductRepository port.
export const pgProductRepository: ProductRepository = {
  findAllByGroup,
  findById,
  create,
  update,
  remove,
};
