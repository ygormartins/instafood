// Composition root: binds each repository port to a concrete adapter.
//
// This is the ONLY place that knows which data store backs the app. Services
// import the wired instances from here, typed as their port interfaces. To move
// to DynamoDB, implement the *Repository interfaces with dynamo adapters and
// swap the right-hand sides below — nothing else in the app needs to change.
import { pgStoreRepository } from './storeRepository.js';
import { pgGroupRepository } from './groupRepository.js';
import { pgProductRepository } from './productRepository.js';
import type { StoreRepository, GroupRepository, ProductRepository } from './types.js';

export const storeRepository: StoreRepository = pgStoreRepository;
export const groupRepository: GroupRepository = pgGroupRepository;
export const productRepository: ProductRepository = pgProductRepository;
