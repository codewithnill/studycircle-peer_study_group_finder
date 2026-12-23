// borrows "Module" to group related classes together.
import { Module } from '@nestjs/common';
// borrows the file service of this module.
import { StorageService } from './storage.service';

// @Module() is the decorator that describes a module.
// "providers" creates the service. "exports" lets other modules use it.
@Module({
  providers: [StorageService],
  exports: [StorageService],
})
// the module for saving, reading and deleting files.
export class StorageModule {}