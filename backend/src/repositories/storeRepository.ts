import {
  DeleteCommand,
  GetCommand,
  PutCommand,
  QueryCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";
import { dynamoDb } from "../db/client.js";
import type { Store, CreateStoreInput, UpdateStoreInput } from "../types.js";
import type { StoreRepository } from "./types.js";
import { v4 as uuuidV4 } from "uuid";
import { TABLE_NAME } from "../db/tables.js";

async function findAll(): Promise<Store[]> {
  const listCommand = new QueryCommand({
    TableName: TABLE_NAME,
    IndexName: "entity-index",
    KeyConditionExpression: "entity = :entity",
    ExpressionAttributeValues: {
      ":entity": "store",
    },
  });

  const { Items } = await dynamoDb.send(listCommand);

  return (Items || []) as Store[];
}

async function findById(id: string): Promise<Store | null> {
  const getCommand = new GetCommand({
    TableName: TABLE_NAME,
    Key: {
      PK: `STORE#${id}`,
      SK: `STORE#${id}`,
    },
  });

  const { Item } = await dynamoDb.send(getCommand);

  return Item as Store | null;
}

async function create(fields: CreateStoreInput): Promise<Store> {
  const { name, description, address } = fields;

  const id = uuuidV4();

  const item: Store = {
    PK: `STORE#${id}`,
    SK: `STORE#${id}`,
    address: address!,
    name: name!,
    description: description!,
    id,
    entity: "store",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const insertCommand = new PutCommand({ Item: item, TableName: TABLE_NAME });
  await dynamoDb.send(insertCommand);

  return item;
}

async function update(
  id: string,
  fields: UpdateStoreInput
): Promise<Store | null> {
  const { name, description, address } = fields;

  const updateExpressions = [];

  if (name !== undefined) {
    updateExpressions.push("#name = :name");
  }

  if (description !== undefined) {
    updateExpressions.push("description = :description");
  }

  if (address !== undefined) {
    updateExpressions.push("address = :address");
  }

  updateExpressions.push("updated_at = :updated_at");

  const updateExpression = "SET " + updateExpressions.join(", ");

  const updateCommand = new UpdateCommand({
    TableName: TABLE_NAME,
    Key: {
      PK: `STORE#${id}`,
      SK: `STORE#${id}`,
    },
    UpdateExpression: updateExpression,
    ExpressionAttributeValues: {
      ":name": name,
      ":description": description,
      ":address": address,
      ":updated_at": new Date().toISOString(),
    },
    ExpressionAttributeNames: {
      "#name": "name",
    },
    ReturnValues: "ALL_NEW",
  });

  const { Attributes } = await dynamoDb.send(updateCommand);

  return Attributes as Store | null;
}

async function remove(id: string): Promise<boolean> {
  const deleteCommand = new DeleteCommand({
    TableName: TABLE_NAME,
    Key: {
      PK: `STORE#${id}`,
      SK: `STORE#${id}`,
    },
  });

  const { Attributes } = await dynamoDb.send(deleteCommand);

  return !!Attributes;
}

// pg adapter implementing the StoreRepository port.
export const pgStoreRepository: StoreRepository = {
  findAll,
  findById,
  create,
  update,
  remove,
};
