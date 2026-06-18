import {
  DeleteCommand,
  GetCommand,
  PutCommand,
  QueryCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";
import { dynamoDb } from "../db/client.js";
import type { Group, CreateGroupInput, UpdateGroupInput } from "../types.js";
import type { GroupRepository } from "./types.js";
import { TABLE_NAME } from "../db/tables.js";
import { v4 as uuuidV4 } from "uuid";

async function findAllByStore(storeId: string): Promise<Group[]> {
  const queryCommand = new QueryCommand({
    TableName: TABLE_NAME,
    IndexName: "entity-pk-index",
    KeyConditionExpression: "entity = :entity and PK = :pk",
    ExpressionAttributeValues: {
      ":entity": "group",
      ":pk": `STORE#${storeId}`,
    },
  });

  const { Items } = await dynamoDb.send(queryCommand);

  return (Items || []) as Group[];
}

async function findById(id: string, storeId: string): Promise<Group | null> {
  const getCommand = new GetCommand({
    TableName: TABLE_NAME,
    Key: {
      PK: `STORE#${storeId}`,
      SK: `GROUP#${id}`,
    },
  });

  const { Item } = await dynamoDb.send(getCommand);

  return Item as Group | null;
}

async function create(
  storeId: string,
  fields: CreateGroupInput
): Promise<Group> {
  const id = uuuidV4();

  const item: Group = {
    PK: `STORE#${storeId}`,
    SK: `GROUP#${id}`,
    id,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    description: fields.description || null,
    entity: "group",
    name: fields.name,
    product_count: 0,
    store_id: storeId,
  };

  const putCommand = new PutCommand({
    TableName: TABLE_NAME,
    Item: item,
  });

  await dynamoDb.send(putCommand);

  return item;
}

async function update(
  id: string,
  storeId: string,
  fields: UpdateGroupInput
): Promise<Group | null> {
  const { name, description } = fields;

  const updateExpressions = [];

  if (name !== undefined) {
    updateExpressions.push("#name = :name");
  }

  if (description !== undefined) {
    updateExpressions.push("description = :description");
  }

  updateExpressions.push("updated_at = :updated_at");

  const updateExpression = "SET " + updateExpressions.join(", ");

  const updateCommand = new UpdateCommand({
    TableName: TABLE_NAME,
    Key: {
      PK: `STORE#${storeId}`,
      SK: `GROUP#${id}`,
    },
    UpdateExpression: updateExpression,
    ExpressionAttributeValues: {
      ":name": name,
      ":description": description,
      ":updated_at": new Date().toISOString(),
    },
    ExpressionAttributeNames: {
      "#name": "name",
    },
    ReturnValues: "ALL_NEW",
  });

  const { Attributes } = await dynamoDb.send(updateCommand);

  return Attributes as Group | null;
}

async function remove(id: string, storeId: string): Promise<boolean> {
  const deleteCommand = new DeleteCommand({
    TableName: TABLE_NAME,
    ReturnValues: "ALL_OLD",
    Key: {
      PK: `STORE#${storeId}`,
      SK: `GROUP#${id}`,
    },
  });

  const { Attributes } = await dynamoDb.send(deleteCommand);

  return !!Attributes;
}

// pg adapter implementing the GroupRepository port.
export const pgGroupRepository: GroupRepository = {
  findAllByStore,
  findById,
  create,
  update,
  remove,
};
