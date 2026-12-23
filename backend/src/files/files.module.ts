// borrows "Module" to group related classes together.
import { Module } from '@nestjs/common';
// borrows the module that saves files on disk.
import { StorageModule } from '../storage/storage.module';
// borrows the controller and the service of this module.
import { FilesController } from './files.controller';
import { FilesService } from './files.service';

// @Module() wires the parts together. "imports" brings in the storage service.
@Module({
  imports: [StorageModule],
  controllers: [FilesController],
  providers: [FilesService],
})
// the module for the files section of a group.
export class FilesModule {}